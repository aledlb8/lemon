import type { Page } from "@playwright/test"
import sharp from "sharp"
import { expect, signIn, test } from "./fixtures"

// Build a tiny, silent WebM in Chromium so the test needs no binary fixture or encoder dependency.
async function recordSample(page: Page) {
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Missing 2D canvas")
    canvas.width = 128
    canvas.height = 72
    const stream = canvas.captureStream(15)
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8" })
    const chunks: Blob[] = []
    const finished = new Promise<void>((resolve, reject) => {
      recorder.ondataavailable = (event) => chunks.push(event.data)
      recorder.onerror = () => reject(new Error("Failed to record sample"))
      recorder.onstop = () => resolve()
    })
    recorder.start()
    for (const color of ["#e6ae32", "#fae6bd", "#d18515"]) {
      context.fillStyle = color
      context.fillRect(0, 0, 128, 72)
      await new Promise((resolve) => setTimeout(resolve, 120))
    }
    recorder.stop()
    await finished
    for (const track of stream.getTracks()) track.stop()
    return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))
  })
  return Buffer.from(bytes)
}

test("videos load on demand and the preview supports keyboard navigation and focus return", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 360, height: 550 })
  await signIn(page, "filmer")
  const owner = page.request
  const { uploadKey } = await (await owner.post("/api/user/upload-key")).json()
  const png = await sharp({ create: { width: 96, height: 96, channels: 3, background: "#ffffff" } })
    .png()
    .toBuffer()
  const video = await recordSample(page)
  const ids: string[] = []
  for (const file of [
    { name: "poster.png", mimeType: "image/png", buffer: png },
    { name: "clip.webm", mimeType: "video/webm", buffer: video },
  ]) {
    const response = await request.post("/api/upload", {
      headers: { "X-Upload-Key": uploadKey, "X-Real-IP": "192.0.2.19" },
      multipart: { file },
    })
    expect(response.status()).toBe(200)
    ids.push((await response.json()).id)
  }

  await page.reload()
  const card = page.getByRole("button", { name: "Preview clip.webm" })
  await expect(card).toBeAttached()
  await expect(card.locator("video")).toHaveCount(0)
  await card.scrollIntoViewIfNeeded()
  await expect(card.locator("video")).toHaveJSProperty("videoWidth", 128)
  await card.click()
  const dialog = page.getByRole("dialog")
  const player = dialog.locator("video")
  await expect(player).toHaveJSProperty("controls", true)
  await expect(player).toHaveJSProperty("videoWidth", 128)
  await dialog.getByRole("button", { name: "Close preview" }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(dialog.getByRole("img", { name: "poster.png" })).toBeVisible()
  await page.keyboard.press("ArrowLeft")
  await expect(player).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(card).toBeFocused()
  for (const id of ids) expect((await owner.delete(`/api/media/${id}`)).status()).toBe(200)
})
