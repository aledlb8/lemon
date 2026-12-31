import assert from "node:assert/strict"
import test from "node:test"
import { libraryHref, libraryQuery, parseTags } from "@/lib/library"
import {
  changeCollectionSchema,
  createCollectionSchema,
  organizeSchema,
} from "@/server/media/library-input"

test("library URLs round-trip combined filters without retaining a stale page", () => {
  const query = libraryQuery({
    collection: "c",
    q: "  (today) + sun ",
    kind: "image",
    visibility: "private",
    sort: "size",
    starred: "1",
    page: "9",
  })
  assert.equal(libraryQuery({ q: "lake\0como" }).q, "lake como")
  const url = new URL(libraryHref(query), "https://example.test")
  assert.equal(url.searchParams.get("page"), null)
  assert.deepEqual(libraryQuery(url.searchParams), query)
  assert.equal(
    libraryHref(libraryQuery({ sort: ["bad"], kind: "gif", visibility: "all" })),
    "/dashboard",
  )
})

test("organization inputs only allow bounded owner actions", () => {
  const id = "a".repeat(24)
  const result = organizeSchema.parse({
    action: "favorite",
    ids: [id, id.toUpperCase()],
    favorite: true,
  })
  assert.deepEqual(result, { action: "favorite", favorite: true, ids: [id] })
  assert.deepEqual(parseTags(" Art, ART, design, ,"), ["art", "design"])
  for (const input of [
    { action: "favorite", ids: [id], favorite: "true" },
    { action: "details", id, note: "x".repeat(601), tags: [] },
    { action: "details", id, note: "", tags: ["x".repeat(33)] },
    { action: "details", id, note: "", tags: [], visibility: "public" },
  ])
    assert.equal(organizeSchema.safeParse(input).success, false)
  for (const input of [
    { name: " " },
    { name: "Good", color: "bad" },
    { name: "Good", ids: [id, "nope"] },
    { name: "Test", shareToken: "unsafe" },
  ])
    assert.equal(createCollectionSchema.safeParse(input).success, false)
  assert.equal(
    changeCollectionSchema.safeParse({ action: "share", enabled: "false" }).success,
    false,
  )
})
