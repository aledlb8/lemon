import { randomUUID } from "node:crypto"
import { fileTypeFromBuffer } from "file-type"
import type { Types } from "mongoose"
import { ROLE, type Visibility } from "@/lib/contracts"
import { fileExtension, MAX_FILE_SIZE } from "@/lib/media"
import { hashToken } from "@/server/auth/tokens"
import { readBody } from "@/server/http/body"
import { HttpError } from "@/server/http/errors"
import { clientIp, enforceLimit } from "@/server/http/rate-limit"
import { MediaModel } from "@/server/models/media"
import { type User, UserModel } from "@/server/models/user"
import { deleteBlob, writeBlob } from "./storage"

const MAX_MULTIPART_SIZE = MAX_FILE_SIZE + 64 * 1024

export function safeFilename(name: string) {
  const value = name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 120)
  return value || "upload"
}

function headerKey(request: Request) {
  const header = request.headers.get("x-upload-key")?.trim()
  if (header) return header
  return request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1]
}

async function parseForm(request: Request) {
  const type = request.headers.get("content-type")
  if (!type?.toLowerCase().startsWith("multipart/form-data;")) {
    throw new HttpError(400, "Expected multipart form data.")
  }
  const body = await readBody(request, MAX_MULTIPART_SIZE)
  try {
    return await new Response(body, { headers: { "content-type": type } }).formData()
  } catch {
    throw new HttpError(400, "Invalid form data.")
  }
}

async function uploadUser(key: string) {
  const user = await UserModel.findOne({ uploadKeyHash: hashToken(key) })
    .select("role settings")
    .lean()
  if (!user || user.role === ROLE.banned) throw new HttpError(401, "Invalid upload key.")
  await enforceLimit("uploadUser", user._id.toString())
  return user
}

export async function upload(request: Request) {
  await enforceLimit("uploadIp", clientIp(request))
  const key = headerKey(request)
  // Authenticate header-based clients before buffering their files. Legacy form
  // uploads are accepted within the same hard byte limit.
  const authenticated = key ? await uploadUser(key) : null
  const form = await parseForm(request)
  const formKey = form.get("key")
  if (!authenticated && (typeof formKey !== "string" || !formKey.trim())) {
    throw new HttpError(401, "Send the upload key using X-Upload-Key or a Bearer token.")
  }
  const user = authenticated ?? (await uploadUser(String(formKey).trim()))
  return saveFile(form, user._id, user.settings?.defaultVisibility ?? "public")
}

// A dashboard session never needs to read, replace or store the ShareX credential.
export async function uploadFromSession(request: Request, user: User) {
  await enforceLimit("uploadUser", user._id.toString())
  const form = await parseForm(request)
  const visibility = form.get("visibility") ?? user.settings?.defaultVisibility ?? "public"
  if (visibility !== "private" && visibility !== "public")
    throw new HttpError(400, "Choose a valid visibility.")
  return saveFile(form, user._id, visibility)
}

async function saveFile(form: FormData, userId: Types.ObjectId, visibility: Visibility) {
  const file = form.get("file")
  if (!(file instanceof File) || file.size === 0) throw new HttpError(400, "Missing or empty file.")
  if (file.size > MAX_FILE_SIZE) throw new HttpError(413, "File exceeds the 4.5 MB limit.")

  const originalName = safeFilename(file.name)
  const bytes = new Uint8Array(await file.arrayBuffer())
  // Declared Content-Type and extensions are not proof that a file is safe to preview.
  const detected = await fileTypeFromBuffer(bytes).catch(() => undefined)
  const contentType = detected?.mime ?? "application/octet-stream"
  const pathname = `${userId}/${randomUUID()}.${fileExtension(originalName)}`
  const blob = await writeBlob(pathname, bytes, contentType).catch(() => {
    throw new HttpError(502, "Upload failed. Please try again.")
  })
  try {
    return await MediaModel.create({
      ...blob,
      userId,
      visibility,
      originalName,
      contentType,
      size: file.size,
    })
  } catch (error) {
    await deleteBlob(blob).catch(() => console.error("Orphaned upload", pathname))
    throw error
  }
}
