import type { Page } from "@playwright/test"
import sharp from "sharp"
import { testPassword } from "../support/app"
import { expect, test } from "./fixtures"

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true })
}

async function downloadPNG(page: Page) {
  const saved = page.waitForEvent("download")
  await button(page, "Download PNG").click()
  const file = await saved
  expect(file.suggestedFilename()).toBe("local-lemon.png")
  return sharp(await file.path())
}

async function sampleInput() {
  const buffer = await sharp({
    create: { width: 240, height: 120, channels: 3, background: "#efab3c" },
  })
    .png()
    .toBuffer()
  return { name: "local.png", buffer, mimeType: "image/png" }
}

test("a visitor explores a collection and opens a postcard in Studio", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/")
  await page.getByRole("link", { name: /Explore Italian summer/ }).click()
  await expect(page.getByRole("heading", { name: "Italian summer" })).toBeVisible()
  await button(page, "Preview Cliffs of Sorrento").click()
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByRole("heading")).toHaveText("Cliffs of Sorrento")
  await page.keyboard.press("ArrowRight")
  await expect(dialog.getByRole("heading")).toHaveText("Lemon grove")
  await dialog.getByRole("link", { name: "Open Lemon grove in Studio" }).click()
  await expect(page).toHaveURL(/\/studio\?sample=06475$/)
  await expect(page.locator("canvas")).toBeVisible()
  await expect(button(page, "Save private copy")).toHaveCount(0)
  await button(page, "Pin").click()
  const canvas = button(page, "Annotate image")
  await canvas.focus()
  await page.keyboard.press("ArrowLeft")
  await page.keyboard.press("Enter")
  await expect(button(page, "Undo")).toBeEnabled()
  await page.keyboard.press("Control+z")
  await expect(button(page, "Undo")).toBeDisabled()
  await page.keyboard.press("Control+Shift+z")
  await expect(button(page, "Undo")).toBeEnabled()
})

test("local edits stay on the device and exported covers survive reframing and undo", async ({
  page,
}) => {
  const writes: string[] = []
  page.on("request", (req) => {
    if (req.method() !== "GET" && req.method() !== "HEAD") writes.push(req.url())
  })
  await page.goto("/studio?tool=cover")
  const canvas = page.locator("canvas")
  await expect(canvas).toBeVisible()
  await expect(button(page, "Cover")).toHaveAttribute("aria-pressed", "true")
  await page.getByLabel("Choose an image").setInputFiles(await sampleInput())
  await expect(page.getByText("local.png", { exact: true })).toBeVisible()
  await button(page, "Remove frame").click()
  await expect(canvas).toHaveAttribute("width", "240")
  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error("Canvas not visible")
  const at = (x: number, y: number) =>
    page.mouse.move(bounds.x + x * bounds.width, bounds.y + y * bounds.height)
  await at(0.3, 0.3)
  await page.mouse.down()
  await at(0.7, 0.7)
  await page.mouse.up()
  await button(page, "Undo").click()
  const pixel = async (x: number, y: number) =>
    Array.from(
      await (await downloadPNG(page))
        .extract({ left: x, top: y, width: 1, height: 1 })
        .ensureAlpha()
        .raw()
        .toBuffer(),
    )
  expect(await pixel(120, 60)).toEqual([239, 171, 60, 255])
  await button(page, "Redo").click()
  await button(page, "1:1").click()
  await expect(canvas).toHaveAttribute("height", "240")
  const png = await downloadPNG(page)
  expect(await png.metadata()).toMatchObject({ width: 240, height: 240, format: "png" })
  expect(await pixel(120, 120)).toEqual([18, 22, 23, 255])
  expect(await pixel(120, 5)).toEqual([0, 0, 0, 0])
  await page.getByLabel("Choose an image").setInputFiles(await sampleInput())
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await button(page, "Cancel").click()
  await expect(button(page, "Undo")).toBeEnabled()
  expect(writes).toEqual([])
})

test("Studio saves a separate private PNG and checks access before serving its source", async ({
  page,
  request,
}) => {
  const login = await page.request.post("/api/auth/login", {
    data: { identifier: "designer", password: testPassword },
  })
  expect(login.ok()).toBe(true)
  await page.goto("/studio")
  await expect(page.locator("canvas")).toBeVisible()
  await page.getByLabel("Choose an image").setInputFiles(await sampleInput())
  await expect(page.getByText("local.png", { exact: true })).toBeVisible()
  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/api/media") && r.request().method() === "POST",
  )
  await button(page, "Save private copy").click()
  const result = await saved
  expect(result.status()).toBe(201)
  const { media } = await result.json()
  try {
    expect(media).toMatchObject({
      originalName: "local-lemon.png",
      visibility: "private",
      contentType: "image/png",
    })
    const url = `/studio?file=${media.id}`
    const guest = await request.get(url, { maxRedirects: 0 })
    expect(guest.status()).toBe(307)
    expect(guest.headers().location).toContain("/login")
    expect(await guest.text()).not.toContain(media.originalName)
    await page.route("**/api/media?kind=image**", (route) => route.abort(), { times: 1 })
    await button(page, "Open from library").click()
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Could not connect")
    await button(page, "Try again").click()
    await expect(button(page, "Edit local-lemon.png")).toBeVisible()
    const search = page.getByLabel("Search library images")
    await search.fill("absent")
    await search.press("Enter")
    await expect(page.getByText("No matching images.")).toBeVisible()
    await search.fill("local")
    await search.press("Enter")
    await button(page, "Edit local-lemon.png").click()
    await expect(page.getByText("local-lemon.png", { exact: true })).toBeVisible()
    await page.goto(url)
    await expect(page.getByText("local-lemon.png", { exact: true })).toBeVisible()
    await expect(page.locator("canvas")).toBeVisible()
  } finally {
    expect((await page.request.delete(`/api/media/${media.id}`)).ok()).toBe(true)
  }
})

test("sample picks remain usable when clipboard access is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new DOMException("Clipboard unavailable", "NotAllowedError")
        },
      },
    })
  })
  await page.goto("/c/italy")
  await button(page, "Select files").click()
  await button(page, "Select Blue Grotto").click()
  await button(page, "Select Lemon grove").click()
  await button(page, "Copy links").click()
  const text = await page.getByRole("textbox", { name: "Selected links", exact: true }).inputValue()
  expect(text.split("\n")).toHaveLength(2)
  expect(text).toContain("/studio?sample=06435")
  expect(text).toContain("/studio?sample=06475")
  await page.keyboard.press("Escape")
  await expect(button(page, "Select Blue Grotto")).toHaveAttribute("aria-pressed", "true")
})
