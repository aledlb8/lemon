import { HttpError } from "@/server/http/errors"

export function disposition(mode: "attachment" | "inline", name: string) {
  const safe = name
    .replace(/[^a-zA-Z0-9._ -]/g, "_")
    .trim()
    .slice(0, 150)
  return `${mode}; filename="${safe || "download"}"`
}

export function byteRange(value: string | null, size: number) {
  if (!value) return undefined
  const invalid = new HttpError(416, "Invalid range.", { "content-range": `bytes */${size}` })
  const match = /^bytes=(\d*)-(\d*)$/i.exec(value)
  if (!match || (!match[1] && !match[2])) throw invalid

  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) {
    throw invalid
  }
  return `bytes=${start}-${end}`
}
