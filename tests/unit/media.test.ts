import assert from "node:assert/strict"
import test from "node:test"
import { Types } from "mongoose"
import { ROLE } from "@/lib/contracts"
import { formatSize } from "@/lib/formatting"
import { fileExtension, previewKind } from "@/lib/media"
import { shareXConfig } from "@/lib/sharex"
import { canManageMedia, canViewMedia } from "@/server/media/access"
import { byteRange, disposition } from "@/server/media/headers"
import { isLegacySourceMissing, validatePublicUrl } from "@/server/media/storage"
import { safeFilename } from "@/server/media/upload"
import { offset, pageNumber, pageSize, paginate } from "@/server/pagination"

test("owner and admin can manage media, everyone can view public items", () => {
  const userId = new Types.ObjectId()
  const owner = { _id: userId, role: ROLE.user }
  const admin = { _id: new Types.ObjectId(), role: ROLE.admin }
  for (const viewer of [owner, admin]) {
    assert.equal(canManageMedia(viewer, userId), true)
    assert.equal(canViewMedia(viewer, { userId, visibility: "private" }), true)
  }
  for (const viewer of [
    null,
    { _id: userId, role: ROLE.banned },
    { _id: new Types.ObjectId(), role: ROLE.user },
  ]) {
    assert.equal(canManageMedia(viewer, userId), false)
    assert.equal(canViewMedia(viewer, { userId, visibility: "private" }), false)
    assert.equal(canViewMedia(viewer, { userId, visibility: "public" }), true)
  }
})

test("only supported media types have inline previews", () => {
  for (const type of [
    "image/svg+xml",
    "text/html",
    "application/pdf",
    "image/unknown",
    "video/unknown",
  ])
    assert.equal(previewKind(type), null)
  assert.equal(previewKind("image/webp"), "image")
  assert.equal(previewKind("video/mp4"), "video")
})

test("filename and response headers stay valid for Unicode names and control characters", () => {
  const input = 'a/"b\\c\r\n😀.png'
  const header = disposition("attachment", input)
  assert.match(header, /^attachment; filename="[a-zA-Z0-9._ -]+"$/)
  assert.doesNotThrow(() => new Headers({ "content-disposition": header }))
  assert.equal(safeFilename("..."), "upload")
  assert.equal(safeFilename("x".repeat(130)).length, 120)
  assert.equal(fileExtension("screenshot.PNG"), "png")
  assert.equal(fileExtension("file"), "bin")
  assert.equal(fileExtension("a.unsafe/sub"), "bin")
})

test("single byte ranges accept prefixes, suffixes and open ends, rejecting invalid intervals", () => {
  assert.equal(byteRange(null, 100), undefined)
  assert.equal(byteRange("bytes=10-", 100), "bytes=10-99")
  assert.equal(byteRange("bytes=-10", 100), "bytes=90-99")
  assert.equal(byteRange("bytes=1-10000", 100), "bytes=1-99")
  for (const range of ["bytes=100-", "bytes=5-3", "bytes=-0", "bytes=-", "bytes=0-1,3-4", "none"]) {
    assert.throws(() => byteRange(range, 100), { status: 416 })
  }
})

test("legacy blob references must stay on the exact expected Vercel path and use HTTPS", () => {
  const url = "https://store.public.blob.vercel-storage.com/u/file.jpg"
  assert.equal(validatePublicUrl(url, "u/file.jpg").href, url)
  for (const invalid of [
    url.replace("https", "http"),
    `${url}?q=x`,
    url.replace(".com/", ".com.example/"),
    "https://example.com/u/file.jpg",
  ]) {
    assert.throws(() => validatePublicUrl(invalid, "u/file.jpg"))
  }
  assert.throws(() => validatePublicUrl(url, "other"))
})

test("file pages check only legacy storage and recover when a source is restored", async (t) => {
  const blobPathname = `${"a".repeat(24)}/00000000-0000-4000-8000-000000000000.png`
  const blobUrl = `https://store.public.blob.vercel-storage.com/${blobPathname}`
  const file = { blobUrl, blobPathname }
  let status = 404
  const probe = t.mock.method(globalThis, "fetch", async () => {
    if (!status) throw new Error("Network unavailable")
    return new Response(null, { status })
  })
  assert.equal(
    await isLegacySourceMissing({ ...file, storage: "private", legacyBlobUrl: blobUrl }),
    false,
  )
  assert.equal(probe.mock.callCount(), 0)
  assert.equal(await isLegacySourceMissing(file), true)
  const [call] = probe.mock.calls
  assert.ok(call)
  const [url, options] = call.arguments
  assert.equal(String(url), blobUrl)
  assert.ok(options)
  assert.equal(options.method, "HEAD")
  assert.equal(options.cache, "no-store")
  assert.equal(options.redirect, "error")
  assert.equal(options.headers, undefined)
  status = 410
  assert.equal(await isLegacySourceMissing(file), true)
  for (status of [200, 503, 0]) assert.equal(await isLegacySourceMissing(file), false)
  await assert.rejects(isLegacySourceMissing({ ...file, blobUrl: "https://example.com/x" }))
  assert.equal(probe.mock.callCount(), 5)
})

test("pagination is stable at the boundaries and formatting accounts for large galleries", () => {
  assert.equal(pageNumber("1.5"), 1)
  assert.equal(pageNumber("-1"), 1)
  assert.equal(pageSize("999", 50), 200)
  assert.equal(pageSize("1.5", 50), 50)
  assert.equal(offset(paginate(10, 24, 49)), 48)
  assert.equal(paginate(4, 24, 0).page, 1)
  assert.equal(formatSize(1024 ** 3), "1.00 GB")
})

test("ShareX sends credentials in a header and receives a text URL", () => {
  const config = shareXConfig("https://lemon.example", "test-key")
  assert.equal(config.Headers["X-Upload-Key"], "test-key")
  assert.equal(config.RequestURL, "https://lemon.example/api/upload?format=text")
  assert.equal(config.FileFormName, "file")
  assert.equal(config.RequestMethod, "POST")
  assert.equal(config.URL, "{response}")
})
