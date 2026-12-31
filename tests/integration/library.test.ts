import assert from "node:assert/strict"
import test from "node:test"
import { MongoMemoryServer } from "mongodb-memory-server-core"
import mongoose from "mongoose"
import { ROLE } from "@/lib/contracts"
import { COLLECTION_SIZE, libraryQuery } from "@/lib/library"
import {
  changeCollection,
  createCollection,
  deleteCollection,
  listCollections,
  sharedCollection,
} from "@/server/media/collections"
import { listLibrary, organizeMedia } from "@/server/media/library"
import { listMedia, mediaStats } from "@/server/media/queries"
import { CollectionModel } from "@/server/models/collection"
import { MediaModel } from "@/server/models/media"
import { UserModel } from "@/server/models/user"

test("private library and revocable collections", async (suite) => {
  const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } })
  suite.after(async () => {
    await mongoose.disconnect()
    await mongo.stop()
  })
  await mongoose.connect(mongo.getUri("library"))
  await Promise.all([UserModel.init(), MediaModel.init(), CollectionModel.init()])
  const [author, reader] = await Promise.all(
    ["author", "reader"].map((username) =>
      UserModel.create({
        username,
        email: `${username}@example.test`,
        passwordHash: "unused",
      }),
    ),
  )
  assert.ok(author && reader)
  const userId = author._id
  const fields = {
    userId,
    contentType: "image/png",
    size: 10,
    blobUrl: "https://store.example/file",
    blobPathname: "demo.png",
    storage: "private" as const,
  }
  const item = await MediaModel.create({
    ...fields,
    originalName: "Snapshot[1].png",
    visibility: "public",
  })
  const privateFile = await MediaModel.create({
    ...fields,
    originalName: "hidden.png",
    visibility: "private",
    size: 90,
  })
  const foreign = await MediaModel.create({
    ...fields,
    userId: reader._id,
    originalName: "someone.png",
    visibility: "public",
  })
  const creation = { name: "Moodboard", description: "Draft collection", color: "lagoon" } as const
  const files = async (filters: Record<string, string> = {}) =>
    (await listLibrary(userId, libraryQuery(filters), 1)).media
  await suite.test("search, filters, ordering and paging stay scoped to the owner", async () => {
    for (let n = 0; n < 30; n++)
      await MediaModel.create({
        ...fields,
        contentType: "application/pdf",
        size: n + 1,
        originalName: `Doc ${n}.pdf`,
      })
    assert.equal((await files()).length, 24)
    const found = await files({ q: "sNaPsHoT[1].png" })
    assert.equal(found.length, 1)
    assert.equal(found[0]?.id, item.id)
    assert.equal((await files({ q: ".*" })).length, 0)
    assert.equal((await files({ q: "someone" })).length, 0)
    assert.equal((await files({ visibility: "private", kind: "image" }))[0]?.id, privateFile.id)
    assert.equal((await files({ sort: "size" }))[0]?.id, privateFile.id)
    assert.equal((await files({ sort: "name", kind: "file" }))[2]?.originalName, "Doc 2.pdf")
    assert.equal((await listLibrary(userId, libraryQuery({ kind: "file" }), 2)).media.length, 6)
  })
  await suite.test("notes, tags and stars never escape into public projections", async () => {
    await organizeMedia(userId, {
      action: "details",
      id: item.id,
      note: "Personal draft",
      tags: ["project"],
    })
    await organizeMedia(userId, { action: "favorite", ids: [item.id], favorite: true })
    assert.equal((await files({ q: "personal" }))[0]?.id, item.id)
    assert.equal((await files({ q: "project", starred: "1", kind: "image" }))[0]?.id, item.id)
    assert.equal((await mediaStats(userId)).favoriteCount, 1)
    const publicPage = await listMedia({ userId, visibility: "public" }, 1, 100)
    assert.doesNotMatch(JSON.stringify(publicPage), /favorite|Personal draft|project|tags|blobUrl/)
    await assert.rejects(
      organizeMedia(userId, { action: "favorite", ids: [item.id, foreign.id], favorite: false }),
      { status: 404 },
    )
    assert.equal((await files({ starred: "1" })).length, 1)
    await assert.rejects(
      organizeMedia(reader._id, { action: "details", id: item.id, note: "stolen", tags: [] }),
      { status: 404 },
    )
  })
  await suite.test(
    "sharing excludes private files and disabling a link permanently invalidates it",
    async () => {
      const created = await createCollection(userId, { ...creation, ids: [privateFile.id] })
      const { id } = created
      assert.equal(created.shareToken, null)
      await assert.rejects(changeCollection(userId, id, { action: "share", enabled: true }), {
        status: 409,
      })
      await assert.rejects(changeCollection(reader._id, id, { action: "add", ids: [foreign.id] }), {
        status: 404,
      })
      await assert.rejects(changeCollection(userId, id, { action: "add", ids: [foreign.id] }), {
        status: 404,
      })
      await assert.rejects(listLibrary(reader._id, libraryQuery({ collection: id }), 1), {
        status: 404,
      })
      await assert.rejects(deleteCollection(reader._id, id), { status: 404 })
      await Promise.all(
        [1, 2].map(() => changeCollection(userId, id, { action: "add", ids: [item.id] })),
      )
      assert.equal((await listCollections(userId))[0]?.count, 2)
      assert.equal((await files({ collection: id })).length, 2)
      const { shareToken } = await changeCollection(userId, id, { action: "share", enabled: true })
      assert.ok(shareToken)
      assert.equal(
        (await changeCollection(userId, id, { action: "share", enabled: true })).shareToken,
        shareToken,
      )
      const shared = await sharedCollection(shareToken, 1)
      assert.equal(shared?.pagination.total, 1)
      assert.equal(shared?.media[0]?.id, item.id)
      assert.doesNotMatch(JSON.stringify(shared), /hidden|favorite|note|project|mediaIds|blobUrl/)
      await UserModel.updateOne({ _id: userId }, { $set: { role: ROLE.banned } })
      assert.equal(await sharedCollection(shareToken, 1), null)
      await UserModel.updateOne({ _id: userId }, { $set: { role: ROLE.user } })
      await MediaModel.updateOne({ _id: item._id }, { $set: { visibility: "private" } })
      assert.equal((await sharedCollection(shareToken, 1))?.media.length, 0)
      await MediaModel.updateOne({ _id: item._id }, { $set: { visibility: "public" } })
      await changeCollection(userId, id, { action: "share", enabled: false })
      const again = await changeCollection(userId, id, { action: "share", enabled: true })
      assert.ok(again.shareToken && again.shareToken !== shareToken)
      assert.equal(await sharedCollection(shareToken, 1), null)
      await changeCollection(userId, id, { action: "remove", ids: [item.id] })
      assert.equal((await sharedCollection(again.shareToken, 1))?.pagination.total, 0)
      await deleteCollection(userId, id)
      assert.equal(await sharedCollection(again.shareToken, 1), null)
      assert.ok(await MediaModel.exists({ _id: privateFile.id }))
    },
  )
  await suite.test("the size cap is atomic across concurrent additions", async () => {
    const album = await CollectionModel.create({
      ...creation,
      userId,
      mediaIds: Array.from({ length: COLLECTION_SIZE - 1 }, () => new mongoose.Types.ObjectId()),
    })
    const attempts = await Promise.allSettled(
      [item.id, privateFile.id].map((file) =>
        changeCollection(userId, album.id, { action: "add", ids: [file] }),
      ),
    )
    assert.equal(attempts.filter((job) => job.status === "fulfilled").length, 1)
    assert.equal((await listCollections(userId))[0]?.count, COLLECTION_SIZE)
  })
})
