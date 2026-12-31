import { readFile } from "node:fs/promises"
import sharp from "sharp"
import { testPassword } from "../support/app"
import { expect, test } from "./fixtures"

const duration = (video: HTMLVideoElement) => video.duration
const position = (video: HTMLVideoElement) => video.currentTime

test("videos load on demand and the preview supports keyboard navigation and focus return", async ({
  app,
  browserName,
  page,
  request,
}) => {
  const login = await request.post("/api/auth/login", {
    data: { identifier: "filmer", password: testPassword },
  })
  expect(login.status()).toBe(200)
  const { uploadKey } = await (await request.post("/api/user/upload-key")).json()
  const png = await sharp({ create: { width: 96, height: 96, channels: 3, background: "#ffffff" } })
    .png()
    .toBuffer()
  const image = (name: string) => ({ name, mimeType: "image/png", buffer: png })
  const format = browserName === "webkit" ? "mp4" : "webm"
  const name = `clip.${format}`
  const video = await readFile(`tests/fixtures/${name}`)
  const ids: string[] = []
  // Three newer cards keep the video below the fold in the public gallery.
  for (const file of [
    image("poster.png"),
    { name, mimeType: `video/${format}`, buffer: video },
    image("one.png"),
    image("two.png"),
    image("three.png"),
  ]) {
    const response = await request.post("/api/upload", {
      headers: { "X-Upload-Key": uploadKey, "X-Real-IP": "192.0.2.19" },
      multipart: { file },
    })
    expect(response.status()).toBe(200)
    ids.push((await response.json()).id)
  }

  // A guest needs no session. WebKit's media loader rejects self-signed certificates.
  await page.setViewportSize({ width: 360, height: 550 })
  await page.goto(`${app.httpOrigin}/u/filmer`)
  const card = page.getByRole("button", { name: `Preview ${name}` })
  await expect(card).toBeAttached()
  await expect(card.locator("video")).toHaveCount(0)
  await card.scrollIntoViewIfNeeded()
  const thumbnail = card.locator("video")
  await expect(thumbnail).toHaveAttribute("src", /\/preview$/)
  await expect.poll(() => thumbnail.evaluate(duration)).toBeCloseTo(2, 1)
  const src = await thumbnail.getAttribute("src")
  if (!src) throw new Error("Missing video preview URL")
  const range = await page.request.get(src, { headers: { Range: "bytes=32-95" } })
  expect(range.status()).toBe(206)
  expect(range.headers()["content-range"]).toBe(`bytes 32-95/${video.length}`)
  expect(await range.body()).toEqual(video.subarray(32, 96))
  await card.click()
  const dialog = page.getByRole("dialog")
  const player = dialog.locator("video")
  await expect(player).toHaveJSProperty("controls", true)
  await expect.poll(() => player.evaluate(duration)).toBeCloseTo(2, 1)
  await player.evaluate(async (video: HTMLVideoElement) => {
    video.muted = true
    await video.play()
  })
  await expect.poll(() => player.evaluate(position)).toBeGreaterThan(0.15)
  await player.evaluate((video: HTMLVideoElement) => {
    video.currentTime = 1
  })
  await expect.poll(() => player.evaluate(position)).toBeGreaterThanOrEqual(0.9)
  await dialog.getByRole("button", { name: "Close preview" }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(dialog.getByRole("img", { name: "poster.png" })).toBeVisible()
  await page.keyboard.press("ArrowLeft")
  await expect(player).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(card).toBeFocused()
  for (const id of ids) expect((await request.delete(`/api/media/${id}`)).status()).toBe(200)
})
