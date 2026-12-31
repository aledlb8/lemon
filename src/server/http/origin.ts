import { HttpError } from "./errors"

function parseOrigin(value: string) {
  const url = new URL(value)
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("Expected an HTTP(S) origin without a path")
  }
  return url.origin
}

// Do not use client-supplied Host or Forwarded headers to build a ShareX configuration.
export function appOrigin() {
  const configured =
    process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_BASE_URL
  if (configured) return parseOrigin(configured)
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return parseOrigin(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  }
  if (process.env.VERCEL_URL) return parseOrigin(`https://${process.env.VERCEL_URL}`)
  if (process.env.NODE_ENV !== "production") return `http://localhost:${process.env.PORT || 3000}`
  throw new Error("Set APP_ORIGIN to the public URL of this deployment")
}

export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin")
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin !== null && origin !== appOrigin())
  ) {
    throw new HttpError(403, "Invalid origin.")
  }
}
