import type { FormEvent } from "react"
import type { MediaItem, Visibility } from "./contracts"
import { MAX_FILE_SIZE } from "./media"
import type { ShareXConfig } from "./sharex"

export function formValues(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  return Object.fromEntries(new FormData(event.currentTarget))
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again."
}

type Method = "GET" | "POST" | "PATCH" | "DELETE"

export async function request<T = { ok: true }>(
  path: string,
  method: Method,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      signal,
      ...(body === undefined
        ? {}
        : body instanceof FormData
          ? { body }
          : {
              headers: { "content-type": "application/json" },
              body: JSON.stringify(body),
            }),
    })
  } catch {
    throw new Error("Could not connect. Check your connection and try again.")
  }
  const data = await response.json().catch(() => null)
  if (response.status === 413)
    throw new Error("This file exceeds the upload limit. Try a smaller file.")
  if (!response.ok || !data) {
    throw new Error(
      typeof data?.error === "string" ? data.error : "Request failed. Please try again.",
    )
  }
  return data
}

export async function uploadFile(file: File, visibility: Visibility) {
  if (!file.size) throw new Error("This file is empty.")
  if (file.size > MAX_FILE_SIZE) throw new Error("This file is larger than 4.5 MB.")
  const body = new FormData()
  body.set("file", file)
  body.set("visibility", visibility)
  const { media } = await request<{ media: MediaItem }>("/api/media", "POST", body)
  return media
}

export function downloadBlob(data: Blob, name: string) {
  const url = URL.createObjectURL(data)
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function saveConfig(config: ShareXConfig) {
  downloadBlob(
    new Blob([JSON.stringify(config, null, 2)], { type: "application/octet-stream" }),
    "lemon.sxcu",
  )
}
