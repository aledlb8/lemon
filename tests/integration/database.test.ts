import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import test from "node:test"
import { promisify } from "node:util"
import bcrypt from "bcryptjs"
import { MongoMemoryReplSet, MongoMemoryServer } from "mongodb-memory-server-core"
import mongoose from "mongoose"
import { ROLE } from "@/lib/contracts"
import {
  createInvite,
  giftInvites,
  listInvites,
  listOwnInvites,
  removeInvite,
  sendInviteWave,
} from "@/server/admin/invites"
import { listUsers, setBan } from "@/server/admin/users"
import {
  authenticate,
  changePassword,
  changeUsername,
  registerAccount,
  rotateUploadKey,
} from "@/server/auth/accounts"
import { verifyPassword } from "@/server/auth/passwords"
import { hashToken } from "@/server/auth/tokens"
import { dbConnect } from "@/server/db"
import { enforceLimit } from "@/server/http/rate-limit"
import { listMedia, mediaStats } from "@/server/media/queries"
import { InviteModel } from "@/server/models/invite"
import { MediaModel } from "@/server/models/media"
import { RateLimitModel } from "@/server/models/rate-limit"
import { SessionModel } from "@/server/models/session"
import { UserModel } from "@/server/models/user"

const password = "TemporaryTest42"
const account = (username: string, inviteCode: string) => ({
  username,
  email: `${username}@example.test`,
  password,
  inviteCode,
})

for (const replica of [false, true]) {
  test(`registration and account integrity on ${replica ? "a replica set" : "standalone MongoDB"}`, async (suite) => {
    const db = replica
      ? await MongoMemoryReplSet.create({
          replSet: { count: 1 },
          instanceOpts: [{ launchTimeout: 60_000 }],
        })
      : await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } })
    suite.after(async () => {
      await mongoose.disconnect()
      await db.stop()
    })
    if (!replica) {
      await suite.test("a failed connection can be retried", async () => {
        process.env.MONGODB_URI = "invalid-uri"
        await assert.rejects(dbConnect())
        assert.equal(globalThis.lemonMongo, undefined)
      })
    }
    process.env.MONGODB_URI = db.getUri("lemon_test")
    await Promise.all(Array.from({ length: 4 }, () => dbConnect()))
    await Promise.all([
      UserModel.createIndexes(),
      InviteModel.createIndexes(),
      SessionModel.createIndexes(),
      MediaModel.createIndexes(),
      RateLimitModel.createIndexes(),
    ])
    const admin = await UserModel.create({
      email: "admin@example.test",
      username: "admin",
      role: ROLE.admin,
      passwordHash: await bcrypt.hash(password, 4),
    })

    await suite.test(
      "an invite can be redeemed by exactly one concurrent registration",
      async () => {
        const { code } = await createInvite(admin._id)
        const results = await Promise.allSettled([
          registerAccount(account("first", code)),
          registerAccount(account("second", code)),
        ])
        assert.equal(results.filter((result) => result.status === "fulfilled").length, 1)
        const failure = results.find((result) => result.status === "rejected")
        assert.equal(failure?.reason.status, 400)
        const invite = await InviteModel.findOne({ code }).orFail()
        assert.ok(invite.usedAt)
        assert.ok(await UserModel.exists({ _id: invite.usedBy }))
        assert.equal(await UserModel.countDocuments(), 2)
        await assert.rejects(removeInvite(invite.id), { status: 409 })
      },
    )

    await suite.test("a duplicate account does not consume a code", async () => {
      const { code } = await createInvite(admin._id)
      await assert.rejects(registerAccount(account("admin", code)), { status: 409 })
      const result = await registerAccount(account("member", code))
      assert.equal(hashToken(result.uploadKey), result.user.uploadKeyHash)
      assert.equal(result.user.role, ROLE.user)
      assert.equal((await UserModel.findById(result.user._id).lean())?.passwordHash, undefined)
    })

    if (replica) return

    await suite.test(
      "old password hashes upgrade on login and password changes increment the session version",
      async () => {
        await assert.rejects(authenticate("admin", "wrong"), { status: 401 })
        await authenticate("admin", password)
        const user = await UserModel.findById(admin._id).select("+passwordHash").lean().orFail()
        assert.ok(user.passwordHash.startsWith("$argon2id$"))
        assert.ok(await verifyPassword(password, user.passwordHash))
        await assert.rejects(changePassword(user, "wrong", "replacement123"), { status: 400 })
        const updated = await changePassword(user, password, "replacement123")
        assert.equal(updated.sessionVersion, 1)
        await assert.rejects(authenticate("admin", password), { status: 401 })
        await authenticate("admin@example.test", "replacement123")
      },
    )

    await suite.test(
      "duplicate usernames and stale key rotations cannot overwrite updates",
      async () => {
        const member = await UserModel.findOne({ username: "member" }).lean().orFail()
        await assert.rejects(changeUsername(member, "admin"), { status: 409 })
        const result = await Promise.allSettled([rotateUploadKey(member), rotateUploadKey(member)])
        assert.equal(result.filter((row) => row.status === "fulfilled").length, 1)
        assert.equal(result.find((row) => row.status === "rejected")?.reason.status, 409)
      },
    )

    await suite.test(
      "gifts are attributed to their owner and invite waves skip admins sending them and banned users",
      async () => {
        const member = await UserModel.findOne({ username: "member" }).lean().orFail()
        const gift = await giftInvites(admin._id, "member", 2)
        assert.equal(gift.invites.length, 2)
        const first = gift.invites[0]
        assert.ok(first)
        const { user } = await registerAccount(account("friend", first.code))
        const listing = await listUsers(1)
        assert.equal(listing.users.find((row) => row.id === user.id)?.invitedBy, "member")
        const stats = await listInvites(1)
        assert.equal(stats.gifted, 2)
        assert.equal(stats.unused, 1)
        await assert.rejects(setBan(admin._id, admin.id, true), { status: 400 })
        await setBan(admin._id, user.id, true)
        await setBan(admin._id, user.id, true)
        assert.equal((await UserModel.findById(user.id).lean())?.sessionVersion, 1)
        await assert.rejects(authenticate("friend", password), { status: 403 })
        const wave = await sendInviteWave(admin._id, 2)
        assert.equal(wave.totalUsers, 2)
        assert.equal(wave.totalCreated, 4)
        assert.equal((await listOwnInvites(user._id, 1)).pagination.total, 0)
        assert.equal((await listOwnInvites(admin._id, 1)).pagination.total, 0)
        assert.equal((await listOwnInvites(member._id, 1)).pagination.total, 3)
        await setBan(admin._id, user.id, false)
        assert.equal((await UserModel.findById(user.id).lean())?.role, ROLE.user)
        await removeInvite(gift.invites[1]?.id ?? "")
        assert.equal((await listOwnInvites(member._id, 1)).pagination.total, 2)
      },
    )

    await suite.test(
      "database counters apply one shared limit to concurrent requests",
      async () => {
        const attempts = await Promise.allSettled(
          Array.from({ length: 12 }, () => enforceLimit("changePassword", "account-test")),
        )
        assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 5)
        for (const failed of attempts.filter((r) => r.status === "rejected")) {
          assert.equal(failed.reason.status, 429)
          assert.ok(Number(failed.reason.headers["retry-after"]) > 0)
        }
        const entry = await RateLimitModel.findOne().lean().orFail()
        assert.equal(entry.hits, 12)
        assert.ok(!entry._id.includes("account-test"))
        assert.ok(entry.expiresAt instanceof Date)
      },
    )

    await suite.test(
      "totals include items after 200 and pagination breaks timestamp ties deterministically",
      async () => {
        const timestamp = new Date("2026-01-01T00:00:00Z")
        await MediaModel.insertMany(
          Array.from({ length: 207 }, (_, index) => ({
            userId: admin._id,
            originalName: `image-${index}.png`,
            contentType: "image/png",
            size: 100,
            visibility: index % 2 ? "public" : "private",
            blobUrl: "https://example.test",
            blobPathname: `file-${index}`,
            createdAt: timestamp,
          })),
        )
        const stats = await mediaStats(admin._id)
        assert.deepEqual(stats, {
          total: 207,
          totalSize: 20700,
          favoriteCount: 0,
          publicCount: 103,
          imageCount: 207,
          videoCount: 0,
          lastUpload: timestamp.toISOString(),
        })
        const first = await listMedia({ userId: admin._id }, 1, 200)
        const second = await listMedia({ userId: admin._id }, 2, 200)
        assert.equal(second.media.length, 7)
        assert.equal(new Set([...first.media, ...second.media].map((item) => item.id)).size, 207)
        assert.ok(first.media.every((item) => !("blobUrl" in item)))
        const publicPage = await listMedia({ userId: admin._id, visibility: "public" }, 1)
        assert.equal(publicPage.pagination.total, 103)
        assert.ok(publicPage.media.every((item) => item.visibility === "public"))
      },
    )

    await suite.test(
      "release tooling can run twice without dropping operator indexes",
      async () => {
        const checkIndexes = () =>
          promisify(execFile)(process.execPath, ["--import", "tsx", "scripts/create-indexes.ts"], {
            env: process.env,
            windowsHide: true,
          })
        // Simulate a collection from the old schema with a custom index.
        await MediaModel.collection.createIndex({ originalName: 1 }, { name: "operator_index" })
        await MediaModel.collection.dropIndex("userId_1_visibility_1_createdAt_-1__id_-1")
        await SessionModel.collection.dropIndex("expiresAt_-1")
        await SessionModel.collection.createIndex({ expiresAt: 1 })
        const legacy = await SessionModel.collection.insertOne({
          tokenHash: hashToken("legacy-session"),
          userId: admin._id,
          expiresAt: new Date(0),
        })
        for (let run = 0; run < 2; run++) {
          assert.match((await checkIndexes()).stdout, /All application indexes are ready/)
        }
        const names = (await MediaModel.listIndexes()).map((index) => index.name)
        const sessions = await SessionModel.listIndexes()
        assert.equal(
          sessions.find((index) => index.name === "expiresAt_1")?.expireAfterSeconds,
          undefined,
        )
        const expiry = sessions.find((index) => index.name === "expiresAt_-1")
        assert.equal(expiry?.expireAfterSeconds, 0)
        assert.deepEqual(expiry?.partialFilterExpression, { version: { $exists: true } })
        assert.ok(await SessionModel.exists({ _id: legacy.insertedId }))
        assert.ok(names.includes("operator_index"))
        assert.ok(names.includes("userId_1_visibility_1_createdAt_-1__id_-1"))
      },
    )

    await suite.test("the bootstrap command creates one administrator only", async () => {
      const env = { ...process.env, MONGODB_URI: db.getUri("lemon_setup_test") }
      const create = (user: string) =>
        promisify(execFile)(
          process.execPath,
          [
            "--import",
            "tsx",
            "scripts/create-admin.ts",
            "--email",
            `${user}@example.org`,
            "--username",
            user,
          ],
          { env, windowsHide: true },
        )
      const { stdout } = await create("firstadmin")
      assert.match(stdout, /Initial password:/)
      await assert.rejects(create("anotheradmin"), /administrator already exists/)
    })
  })
}
