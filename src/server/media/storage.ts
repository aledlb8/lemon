import { del, get, put } from "@vercel/blob"
import { HttpError } from "@/server/http/errors"
import type { Media } from "@/server/models/media"

export type StoredFile = Pick<Media, "blobUrl" | "blobPathname" | "storage" | "legacyBlobUrl">
type ReadOptions = { signal?: AbortSignal; range?: string; fresh?: boolean }

// During a migration, Vercel can keep the existing public connection and
// provide a separate OIDC identity for the private store. A new installation
// can use the SDK's standard BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN defaults.
function privateStore() {
  return {
    storeId: process.env.PRIVATE_BLOB_STORE_ID || undefined,
    token: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN || undefined,
  }
}

function publicToken() {
  const legacy = process.env.LEGACY_BLOB_READ_WRITE_TOKEN
  if (legacy) return legacy
  const { storeId, token } = privateStore()
  return storeId || token ? process.env.BLOB_READ_WRITE_TOKEN : undefined
}

export function validatePublicUrl(value: string, pathname: string) {
  const url = new URL(value)
  if (
    url.protocol !== "https:" ||
    !/^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/i.test(url.hostname) ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== `/${pathname}`
  ) {
    throw new Error("Unexpected legacy Blob URL")
  }
  return url
}

function validatePathname(pathname: string) {
  // Lemon generates an owner ID followed by a UUID and an extension.
  if (!/^[a-f0-9]{24}\/[a-f0-9-]{36}\.[a-zA-Z0-9_-]{1,120}$/.test(pathname)) {
    throw new Error("Unexpected Blob pathname")
  }
}

// Only check legacy links on their detail page. A gallery must never probe every object.
// Transient storage errors should leave the normal preview and download available to retry.
export async function isLegacySourceMissing(file: StoredFile) {
  if (file.storage === "private") return false
  validatePathname(file.blobPathname)
  const url = validatePublicUrl(file.blobUrl, file.blobPathname)
  const response = await fetch(url, {
    method: "HEAD",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(2500),
  }).catch(() => null)
  return response?.status === 404 || response?.status === 410
}

export async function writeBlob(pathname: string, bytes: Uint8Array, contentType: string) {
  validatePathname(pathname)
  const blob = await put(pathname, Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength), {
    ...privateStore(),
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType,
  })
  return { blobUrl: blob.url, blobPathname: blob.pathname, storage: "private" as const }
}

export async function readPrivateBlob(pathname: string, options: ReadOptions = {}) {
  validatePathname(pathname)
  const endpoint = process.env.VERCEL_BLOB_API_URL
  const resource = endpoint ? new URL(pathname, endpoint).href : pathname
  return get(resource, {
    ...privateStore(),
    access: "private",
    abortSignal: options.signal,
    useCache: !options.fresh,
    headers: options.range ? { range: options.range } : undefined,
  })
}

export async function readBlob(file: StoredFile, options: ReadOptions = {}) {
  validatePathname(file.blobPathname)
  const headers = new Headers()
  if (options.range) headers.set("range", options.range)
  if (file.storage === "private") {
    // Resolve against the configured store, never send credentials to a URL taken from MongoDB.
    const result = await readPrivateBlob(file.blobPathname, options)
    if (!result) throw new HttpError(404, "Stored file is unavailable.")
    if (result.statusCode !== 200) throw new HttpError(502, "Stored file is unavailable.")
    return { stream: result.stream, headers: result.headers }
  }

  const url = validatePublicUrl(file.blobUrl, file.blobPathname)
  const result = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    headers,
    signal: options.signal,
  })
  if (result.status === 404) throw new HttpError(404, "Stored file is unavailable.")
  if (!result.ok || !result.body) throw new HttpError(502, "Stored file is unavailable.")
  return { stream: result.body, headers: result.headers }
}

export async function deletePublicBlob(url: string, pathname: string) {
  validatePublicUrl(url, pathname)
  const token = publicToken()
  if (!token) throw new HttpError(503, "Legacy storage needs to be configured by an administrator.")
  await del(url, { token })
}

export async function deleteBlob(file: StoredFile) {
  validatePathname(file.blobPathname)
  if (!file.storage) return deletePublicBlob(file.blobUrl, file.blobPathname)
  if (file.legacyBlobUrl) await deletePublicBlob(file.legacyBlobUrl, file.blobPathname)
  await del(file.blobPathname, privateStore())
}
