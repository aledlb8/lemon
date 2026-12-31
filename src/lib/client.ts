import type { FormEvent } from "react"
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
): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      ...(body === undefined
        ? {}
        : {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          }),
    })
  } catch {
    throw new Error("Could not connect. Check your connection and try again.")
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw new Error(
      typeof data?.error === "string" ? data.error : "Request failed. Please try again.",
    )
  }
  return data
}

export function saveConfig(config: ShareXConfig) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(config, null, 2)], { type: "application/octet-stream" }),
  )
  const link = document.createElement("a")
  link.href = url
  link.download = "lemon.sxcu"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
