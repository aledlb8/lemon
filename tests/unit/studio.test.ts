import assert from "node:assert/strict"
import test from "node:test"
import {
  beginMark,
  DEFAULT_FRAME,
  drawingReducer,
  EMPTY_DRAWING,
  imagePoint,
  layout,
  moveMark,
  PLAIN_FRAME,
  RATIOS,
} from "@/features/studio/composition"
import { outputName } from "@/features/studio/image-source"

test("frames preserve the source aspect and keep preview and export annotations aligned", () => {
  const source = { width: 1920, height: 1080 }
  const plain = layout(source, PLAIN_FRAME)
  assert.deepEqual(plain.image, { ...source, x: 0, y: 0 })
  for (const ratio of Object.keys(RATIOS) as (keyof typeof RATIOS)[]) {
    for (const side of [1440, 4096]) {
      const box = layout(source, { ...DEFAULT_FRAME, ratio }, side)
      assert.ok(Math.max(box.width, box.height) <= side)
      assert.ok(Math.abs(box.image.width / box.image.height - 16 / 9) < 0.01)
      if (ratio !== "Auto") assert.ok(Math.abs(box.width / box.height - RATIOS[ratio]) < 0.002)
      const { image } = box
      assert.deepEqual(
        imagePoint({ x: image.x + image.width / 2, y: image.y + image.height / 4 }, box),
        { x: 0.5, y: 0.25 },
      )
      assert.equal(imagePoint({ x: 0, y: 0 }, box), null)
      assert.deepEqual(imagePoint({ x: 0, y: box.height }, box, true), { x: 0, y: 1 })
    }
  }
  assert.equal(outputName("screenshot.v2.jpeg"), "screenshot.v2-lemon.png")
})

test("a cover remains opaque regardless of the selected ink and undo invalidates stale redo", () => {
  const start = { x: 0.2, y: 0.2 }
  const empty = beginMark("cover", "transparent", start, "")
  assert.equal(empty.color, "#121617")
  assert.equal(drawingReducer(EMPTY_DRAWING, { type: "add", mark: empty }), EMPTY_DRAWING)
  const mark = moveMark(empty, { x: 0.7, y: 0.9 })
  const first = drawingReducer(EMPTY_DRAWING, { type: "add", mark })
  const undo = drawingReducer(first, { type: "undo" })
  assert.deepEqual(undo.marks, [])
  assert.deepEqual(drawingReducer(undo, { type: "redo" }), first)
  const second = drawingReducer(undo, { type: "add", mark: beginMark("pin", "#fff", start, "1") })
  assert.equal(drawingReducer(second, { type: "redo" }), second)
  assert.equal(drawingReducer(first, { type: "reset" }), EMPTY_DRAWING)
})
