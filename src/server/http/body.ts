import type { z } from "zod"
import { HttpError } from "./errors"

const MAX_JSON_SIZE = 16 * 1024

/** Bound chunked bodies too. A Content-Length check alone does not limit memory use. */
export async function readBody(request: Request, limit: number) {
  const tooLarge = () => new HttpError(413, "Request body is too large.")
  if (Number(request.headers.get("content-length")) > limit) throw tooLarge()
  if (!request.body) throw new HttpError(400, "Request body is required.")
  return readBytes(request.body, limit)
}

export async function readBytes(stream: ReadableStream<Uint8Array>, limit: number) {
  const reader = stream.getReader()

  let size = 0
  const chunks: Uint8Array[] = []
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await reader.cancel()
        throw new HttpError(413, "Body is too large.")
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks, size)
}

export async function readJson<T>(request: Request, schema: z.ZodType<T>) {
  const raw = await readBody(request, MAX_JSON_SIZE)
  let input: unknown
  try {
    input = JSON.parse(raw.toString("utf8"))
  } catch {
    throw new HttpError(400, "Invalid JSON body.")
  }
  const result = schema.safeParse(input)
  if (!result.success)
    throw new HttpError(400, result.error.issues[0]?.message ?? "Invalid request.")
  return result.data
}
