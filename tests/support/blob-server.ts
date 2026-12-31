import { once } from "node:events"
import { createServer, type ServerResponse } from "node:http"
import { buffer } from "node:stream/consumers"

export const TEST_BLOB_TOKEN = "vercel_blob_rw_localonly_test"

export async function startBlobServer() {
  const files = new Map<string, { data: Buffer; type: string }>()
  const respond = (response: ServerResponse, status: number, data: unknown) => {
    response.writeHead(status, { "content-type": "application/json" })
    response.end(JSON.stringify(data))
  }

  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", origin)
    if (request.headers.authorization !== `Bearer ${TEST_BLOB_TOKEN}`) {
      return respond(response, 403, {
        error: { code: "forbidden", message: "Invalid test credential" },
      })
    }
    if (request.method === "PUT") {
      const pathname = url.searchParams.get("pathname")
      if (!pathname || request.headers["x-vercel-blob-access"] !== "private") {
        return respond(response, 400, {
          error: { code: "bad_request", message: "Expected private upload" },
        })
      }
      if (files.has(pathname))
        return respond(response, 409, {
          error: { code: "blob_already_exists", message: "Already exists" },
        })
      const type = String(request.headers["x-content-type"])
      const data = await buffer(request)
      files.set(pathname, { data, type })
      const href = `${origin}/${pathname}`
      return respond(response, 200, {
        url: href,
        downloadUrl: href,
        pathname,
        contentType: type,
        contentDisposition: "attachment",
        etag: "test",
      })
    }
    if (request.method === "POST" && url.pathname === "/delete") {
      const { urls } = JSON.parse((await buffer(request)).toString()) as { urls: string[] }
      for (const name of urls) files.delete(name)
      return respond(response, 200, {})
    }
    if (request.method === "GET") {
      const file = files.get(url.pathname.slice(1))
      if (file) {
        const range = request.headers.range?.match(/^bytes=(\d+)-(\d+)$/)
        response.setHeader("content-type", file.type)
        if (range) {
          response.statusCode = 206
          response.setHeader("content-range", `bytes ${range[1]}-${range[2]}/${file.data.length}`)
          return response.end(file.data.subarray(Number(range[1]), Number(range[2]) + 1))
        }
        return response.end(file.data)
      }
    }
    return respond(response, 404, { error: { code: "not_found", message: "No such file" } })
  })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  if (!address || typeof address === "string") throw new Error("No TCP listener")
  const origin = `http://127.0.0.1:${address.port}`
  return {
    origin,
    files,
    async close() {
      server.close()
      server.closeAllConnections()
      await once(server, "close")
    },
  }
}
