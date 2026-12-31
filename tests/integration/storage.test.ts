import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import test from "node:test"
import { MongoMemoryServer } from "mongodb-memory-server-core"
import mongoose from "mongoose"
import { hashToken } from "@/server/auth/tokens"
import { dbConnect } from "@/server/db"
import { migrateMedia } from "@/server/media/migration"
import { listMedia } from "@/server/media/queries"
import { upload } from "@/server/media/upload"
import { MediaModel } from "@/server/models/media"
import { UserModel } from "@/server/models/user"
import { startBlobServer, TEST_BLOB_TOKEN } from "../support/blob-server"

test("storage lifecycle with the real SDK and isolated stores", async (suite) => {
  const db = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } })
  const blob = await startBlobServer()
  suite.after(async () => {
    await blob.close()
    await mongoose.disconnect()
    await db.stop()
  })

  process.env.MONGODB_URI = db.getUri("storage")
  process.env.VERCEL_BLOB_API_URL = blob.origin
  process.env.VERCEL_OIDC_TOKEN = ""
  process.env.BLOB_STORE_ID = ""
  process.env.PRIVATE_BLOB_STORE_ID = ""
  process.env.PRIVATE_BLOB_READ_WRITE_TOKEN = TEST_BLOB_TOKEN
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_legacy_test"
  process.env.LEGACY_BLOB_READ_WRITE_TOKEN = TEST_BLOB_TOKEN

  const localFetch = globalThis.fetch
  const publicStore = "https://legacy.public.blob.vercel-storage.com"
  suite.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input)
    if (url.origin === publicStore) {
      assert.equal(new Headers(init?.headers).has("authorization"), false)
      const file = blob.files.get(url.href)
      return file ? new Response(new Uint8Array(file.data)) : new Response(null, { status: 404 })
    }
    assert.equal(url.origin, blob.origin)
    return localFetch(input, init)
  })
  await dbConnect()
  const key = "test-key"
  const owner = await UserModel.create({
    username: "owner",
    email: "owner@example.test",
    passwordHash: "unused",
    uploadKeyHash: hashToken(key),
  })

  const original = Buffer.from("original data")
  const type = "application/octet-stream"
  async function legacyFile() {
    const pathname = `${owner._id}/${randomUUID()}.bin`
    const url = `${publicStore}/${pathname}`
    blob.files.set(url, { type, data: original })
    const item = await MediaModel.create({
      userId: owner._id,
      visibility: "private",
      originalName: "legacy.bin",
      contentType: type,
      size: original.length,
      blobUrl: url,
      blobPathname: pathname,
    })
    return { url, pathname, id: item._id }
  }

  await suite.test("report is read-only and cleanup needs a verified private copy", async (t) => {
    const { url, id, pathname } = await legacyFile()
    const listing = async () => (await listMedia({ userId: owner._id }, 1)).media[0]
    const legacy = await listing()
    assert.equal(legacy?.hasPublicCopy, true)
    assert.equal(JSON.stringify(legacy).includes(url), false)
    const report = await migrateMedia("report")
    assert.equal(report.remaining, 1)
    assert.equal(report.pendingCleanup, 0)
    assert.equal(report.privateWithPublicSource, 1)
    assert.equal(blob.files.size, 1)
    assert.equal((await migrateMedia("copy")).copied, 1)
    assert.equal((await migrateMedia("copy")).copied, 0)
    assert.equal(blob.files.size, 2)
    assert.equal(blob.files.has(url), true)
    const record = await MediaModel.findById(id).lean().orFail()
    assert.equal(record.storage, "private")
    assert.equal(record.visibility, "private")
    assert.equal(record.legacyBlobUrl, url)
    assert.equal((await listing())?.hasPublicCopy, true)
    assert.equal(record.blobUrl, `${blob.origin}/${pathname}`)
    const error = t.mock.method(console, "error", () => {})
    blob.files.set(pathname, { type, data: Buffer.alloc(original.length) })
    assert.equal((await migrateMedia("cleanup")).failed, 1)
    assert.equal(error.mock.callCount(), 1)
    assert.equal(blob.files.has(url), true)
    blob.files.set(pathname, { type, data: original })
    assert.equal((await migrateMedia("cleanup")).cleaned, 1)
    assert.equal(blob.files.has(url), false)
    assert.ok(blob.files.get(pathname)?.data.equals(original))
    assert.equal((await MediaModel.findById(id).lean())?.legacyBlobUrl, undefined)
    const done = await migrateMedia("report")
    assert.equal(done.pendingCleanup, 0)
    assert.equal(done.privateWithPublicSource, 0)
    assert.equal((await listing())?.hasPublicCopy, undefined)
  })

  await suite.test(
    "interrupted copy and cleanup can resume without overwriting the private file",
    async () => {
      const { url, pathname } = await legacyFile()
      blob.files.set(pathname, { type, data: original })
      assert.equal((await migrateMedia("copy")).copied, 1)
      blob.files.delete(url)
      assert.equal((await migrateMedia("cleanup")).cleaned, 1)
      assert.ok(blob.files.get(pathname)?.data.equals(original))
    },
  )

  await suite.test(
    "an explicit source store keeps other public stores outside the migration",
    async () => {
      const { url, id } = await legacyFile()
      const before = blob.files.size
      await assert.rejects(migrateMedia("copy", ".*"), /Invalid source store/)
      await assert.rejects(migrateMedia("copy", ""), /Invalid source store/)
      assert.equal((await migrateMedia("copy", "store_other")).remaining, 0)
      assert.equal((await migrateMedia("report", "store_legacy")).remaining, 1)
      assert.equal(blob.files.size, before)
      assert.equal((await migrateMedia("copy", "store_LeGaCy")).copied, 1)
      assert.equal((await migrateMedia("cleanup", "store_other")).cleaned, 0)
      assert.equal((await MediaModel.findById(id).lean())?.legacyBlobUrl, url)
      assert.equal((await migrateMedia("cleanup", "store_legacy")).cleaned, 1)
    },
  )

  await suite.test("a failed database insert removes its orphaned private blob", async (t) => {
    const before = blob.files.size
    const data = new FormData()
    data.set("file", new File(["temporary file"], "new.txt"))
    const request = new Request("http://localhost/api/upload", {
      method: "POST",
      headers: { "x-upload-key": key },
      body: data,
    })
    const create = t.mock.method(MediaModel, "create", async () => {
      throw new Error("write failed")
    })
    await assert.rejects(upload(request), /write failed/)
    assert.equal(create.mock.callCount(), 1)
    assert.equal(blob.files.size, before)
  })
})
