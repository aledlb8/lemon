import { HttpError } from "./errors"
import { checkOrigin } from "./origin"

export function json(data: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set("cache-control", "private, no-store")
  return Response.json(data, { ...init, headers })
}

type Handler<Context> = (request: Request, context: Context) => Promise<Response>

export function route<Context = unknown>(handler: Handler<Context>): Handler<Context> {
  return async (request, context) => {
    try {
      if (request.method !== "GET" && request.method !== "HEAD") checkOrigin(request)
      return await handler(request, context)
    } catch (error) {
      if (error instanceof HttpError) {
        return json({ error: error.message }, { status: error.status, headers: error.headers })
      }
      // Query parameters, database errors and SDK messages can contain credentials.
      console.error(
        "Request failed",
        request.method,
        new URL(request.url).pathname,
        error instanceof Error ? error.name : "UnknownError",
      )
      return json({ error: "Something went wrong. Try again later." }, { status: 500 })
    }
  }
}
