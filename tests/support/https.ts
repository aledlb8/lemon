import { spawnSync } from "node:child_process"
import { once } from "node:events"
import { request } from "node:http"
import { createServer } from "node:https"
import { devNull } from "node:os"

// WebKit stores Secure cookies on loopback HTTP but only sends them over HTTPS.
// Generate an ephemeral identity in memory. No key files or system trust changes.
function loopbackCertificate() {
  const { status, stdout } = spawnSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-noenc",
      "-days",
      "1",
      "-config",
      devNull,
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=IP:127.0.0.1",
      "-keyout",
      "-",
      "-out",
      "-",
    ],
    { windowsHide: true, timeout: 15_000 },
  )
  if (status !== 0) throw new Error("WebKit tests require OpenSSL 3 or later on PATH.")
  return stdout
}

export async function startHttpsProxy(port: number) {
  const pem = loopbackCertificate()
  const proxy = createServer({ key: pem, cert: pem }, (client, response) => {
    const upstream = request(
      {
        hostname: "127.0.0.1",
        port,
        path: client.url,
        method: client.method,
        headers: { ...client.headers, "x-forwarded-proto": "https" },
      },
      (reply) => {
        response.writeHead(reply.statusCode ?? 502, reply.headers)
        reply.pipe(response)
      },
    )
    upstream.on("error", () => response.destroy())
    response.on("close", () => upstream.destroy())
    client.pipe(upstream)
  })
  proxy.listen(0, "127.0.0.1")
  await once(proxy, "listening")
  const address = proxy.address()
  if (!address || typeof address === "string") throw new Error("Missing HTTPS listener")
  return {
    origin: `https://127.0.0.1:${address.port}`,
    async close() {
      const closed = once(proxy, "close")
      proxy.close()
      proxy.closeAllConnections()
      await closed
    },
  }
}
