import { spawn } from "node:child_process"
import { once } from "node:events"
import { createServer } from "node:net"
import { resolve } from "node:path"
import { setTimeout as delay } from "node:timers/promises"
import { MongoMemoryServer } from "mongodb-memory-server-core"
import mongoose from "mongoose"
import { ROLE } from "@/lib/contracts"
import { hashPassword } from "@/server/auth/passwords"
import { InviteModel } from "@/server/models/invite"
import { UserModel } from "@/server/models/user"
import { startBlobServer, TEST_BLOB_TOKEN } from "./blob-server"
import { startHttpsProxy } from "./https"

export const testPassword = "Lemon-demo-42"
export const testInvite = "LEMON-EXAMPLE01"

async function freePort() {
  const server = createServer()
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  server.close()
  await once(server, "close")
  if (!address || typeof address === "string") throw new Error("Missing port")
  return address.port
}

async function seed(uri: string) {
  await mongoose.connect(uri)
  try {
    const passwordHash = await hashPassword(testPassword)
    const admin = await UserModel.create({
      email: "admin@example.test",
      username: "admin",
      role: ROLE.admin,
      passwordHash,
    })
    await UserModel.insertMany(
      ["author", "reader", "sender", "filmer", "designer", "curator"].map((username) => ({
        email: `${username}@example.test`,
        username,
        passwordHash,
      })),
    )
    await InviteModel.create({ code: testInvite, createdBy: admin._id })
  } finally {
    await mongoose.disconnect()
  }
}

// Run the actual production server on loopback with disposable storage and no cloud credentials.
export async function startTestApp(secure = false) {
  const cleanup = new AsyncDisposableStack()
  try {
    const db = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } })
    cleanup.defer(async () => {
      await db.stop()
    })
    const blob = await startBlobServer()
    cleanup.defer(blob.close)
    const uri = db.getUri("e2e")
    const port = await freePort()
    const internal = `http://127.0.0.1:${port}`
    const proxy = secure ? await startHttpsProxy(port) : null
    if (proxy) cleanup.defer(proxy.close)
    const origin = proxy?.origin ?? internal
    await seed(uri)
    const server = spawn(
      process.execPath,
      [
        resolve("node_modules/next/dist/bin/next"),
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        stdio: "inherit",
        windowsHide: true,
        env: {
          ...process.env,
          NODE_ENV: "production",
          NEXT_TELEMETRY_DISABLED: "1",
          APP_ORIGIN: origin,
          MONGODB_URI: uri,
          VERCEL_BLOB_API_URL: blob.origin,
          BLOB_READ_WRITE_TOKEN: TEST_BLOB_TOKEN,
          PRIVATE_BLOB_STORE_ID: "",
          PRIVATE_BLOB_READ_WRITE_TOKEN: "",
          LEGACY_BLOB_READ_WRITE_TOKEN: "",
          VERCEL_OIDC_TOKEN: "",
          BLOB_STORE_ID: "",
          TRUSTED_IP_HEADER: "x-real-ip",
        },
      },
    )
    cleanup.defer(async () => {
      if (server.exitCode === null && server.signalCode === null) {
        const exit = once(server, "exit")
        server.kill("SIGTERM")
        await exit
      }
    })
    for (let attempt = 0; attempt < 100; attempt++) {
      if (server.exitCode !== null) break
      const ready = await fetch(`${internal}/login`).catch(() => null)
      if (ready?.ok) {
        await ready.body?.cancel()
        return {
          origin,
          httpOrigin: internal,
          stop: () => cleanup.disposeAsync(),
          files: blob.files,
        }
      }
      await delay(200)
    }
    throw new Error("Unable to start Next.js. Run bun run build before the browser tests.")
  } catch (error) {
    await cleanup.disposeAsync()
    throw error
  }
}
