import sharp from "sharp"
import { MAX_FILE_SIZE, previewKind } from "@/lib/media"
import { getSessionUser } from "@/server/auth/session"
import { readBytes } from "@/server/http/body"
import { HttpError } from "@/server/http/errors"
import { requireObjectId } from "@/server/validation"
import { canViewMedia } from "./access"
import { byteRange, disposition } from "./headers"
import { findMedia } from "./queries"
import { readBlob } from "./storage"

type DeliveryMode = "download" | "preview" | "og"

async function thumbnail(stream: ReadableStream<Uint8Array>) {
  const bytes = await readBytes(stream, MAX_FILE_SIZE)
  // Bound decoded pixels separately from the file's compressed size.
  return sharp(bytes, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize(640, 360, { fit: "cover", withoutEnlargement: true })
    .webp({ quality: 76, effort: 2 })
    .toBuffer()
}

export async function deliver(request: Request, id: string, mode: DeliveryMode) {
  const media = await findMedia(requireObjectId(id))
  if (!media) throw new HttpError(404, "Not found.")
  const viewer = media.visibility === "public" ? null : await getSessionUser()
  if (!canViewMedia(viewer, media)) throw new HttpError(403, "Forbidden.")

  const kind = previewKind(media.contentType)
  if ((mode !== "download" && !kind) || (mode === "og" && kind !== "image")) {
    throw new HttpError(415, "Preview unavailable.")
  }
  const small =
    mode === "preview" &&
    kind === "image" &&
    new URL(request.url).searchParams.get("size") === "thumb"
  const range = small ? undefined : byteRange(request.headers.get("range"), media.size)
  const headers = new Headers({
    "cache-control": "private, no-store",
    "content-type": small ? "image/webp" : kind ? media.contentType : "application/octet-stream",
    "content-disposition": disposition(
      mode === "download" ? "attachment" : "inline",
      media.originalName,
    ),
    "content-security-policy": "default-src 'none'; sandbox",
    "x-content-type-options": "nosniff",
    vary: "Cookie",
  })
  if (media.visibility !== "public") headers.set("cross-origin-resource-policy", "same-origin")
  if (!small) headers.set("accept-ranges", "bytes")

  try {
    const source = await readBlob(media, { signal: request.signal, range })
    const partial = source.headers.get("content-range")
    if (range && partial) headers.set("content-range", partial)
    if (small) {
      const body = await thumbnail(source.stream)
      return new Response(new Uint8Array(body), { headers })
    }
    const length = source.headers.get("content-length")
    if (length && !source.headers.has("content-encoding")) headers.set("content-length", length)
    return new Response(source.stream, { headers, status: range && partial ? 206 : 200 })
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(502, "Unable to read this file.")
  }
}
