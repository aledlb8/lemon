import assert from "node:assert/strict"
import test from "node:test"
import { archiveEntries, portableName } from "@/lib/archive"
import { POSTCARDS } from "@/lib/postcards"

test("ZIP filenames remain unique, portable and inside the archive root", () => {
  const names = [
    "Shot.png",
    "shot.PNG",
    "shot (2).PNG",
    "shot.png",
    "../escape.txt",
    "../../CON",
    "a",
    "A",
  ]
  const entries = archiveEntries(
    names.map((originalName, i) => ({ id: String(i), originalName, size: 11 })),
  )
  assert.deepEqual(
    entries.slice(0, 4).map((e) => e.name),
    ["Shot.png", "shot (2).PNG", "shot (2) (2).PNG", "shot (3).png"],
  )
  assert.equal(new Set(entries.map((e) => e.name.toLowerCase())).size, names.length)
  assert.ok(entries.every((item) => !/[\\/:]/.test(item.name) && !item.name.startsWith(".")))
  assert.equal(portableName("CON.txt"), "_CON.txt")
  assert.equal(portableName("..."), "lemon")
  assert.equal(archiveEntries(POSTCARDS)[0]?.src, "/postcards/06569.webp")
  assert.equal(entries[0]?.src, "/api/media/0/download")
})
