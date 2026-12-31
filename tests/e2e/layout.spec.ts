import { readFile } from "node:fs/promises"
import type { Locator, Page } from "@playwright/test"
import { expect, signIn, test } from "./fixtures"

const phone = { width: 320, height: 568 }
const tablet = { width: 768, height: 1024 }
const desktop = { width: 1280, height: 720 }

async function capture(page: Page, name: string) {
  const { width, height } = await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      Array.from(document.images, (image) => {
        image.loading = "eager"
        return image.decode()
      }),
    )
    return { width: innerWidth, height: innerHeight }
  })
  await page.screenshot({
    path: test.info().outputPath(`${name}-${width}x${height}.png`),
    fullPage: !(await page.getByRole("dialog").isVisible()),
    animations: "disabled",
  })
}

async function fits(container: Locator, width: number) {
  const overflow = await container.evaluate((node) => node.scrollWidth - node.clientWidth)
  expect(overflow, `${container} at ${width}px`).toBeLessThanOrEqual(1)
}

test("home navigation and Studio tools stay inside their own panels", async ({ page }) => {
  await page.goto("/")
  for (const viewport of [phone, tablet, desktop]) {
    await page.setViewportSize(viewport)
    await capture(page, "home")
    await fits(page.getByRole("banner"), viewport.width)
    const lines = await page
      .getByRole("heading", { level: 1 })
      .evaluate((title) =>
        Math.round(title.clientHeight / Number.parseFloat(getComputedStyle(title).lineHeight)),
      )
    expect(lines).toBe(2)
  }

  await page.goto("/studio")
  await expect(page.locator("canvas")).toBeVisible()
  await page.getByRole("button", { name: "Text", exact: true }).click()
  const toolbar = page.getByRole("group", { name: "Editing tools" })
  for (const width of [320, 390, 564, 602, 635, 640, 650, 714, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: width === 1280 ? 720 : 800 })
    await fits(toolbar, width)
    const bounds = await toolbar.evaluate((element) => {
      const row = element.getBoundingClientRect()
      const canvas = element.closest("section")?.getBoundingClientRect()
      if (!canvas) throw new Error("Missing canvas panel")
      const buttons = Array.from(element.querySelectorAll("button"), (button) =>
        button.getBoundingClientRect(),
      )
      return {
        centerOffset: Math.abs((row.left + row.right - canvas.left - canvas.right) / 2),
        left: Math.min(...buttons.map(({ left }) => left)) - row.left,
        right: row.right - Math.max(...buttons.map(({ right }) => right)),
      }
    })
    expect(bounds.centerOffset, `toolbar at ${width}px`).toBeLessThanOrEqual(1)
    expect(Math.min(bounds.left, bounds.right), `toolbar at ${width}px`).toBeGreaterThanOrEqual(2)
    if ([320, 564, 640, 1280].includes(width)) await capture(page, "studio")
  }
})

test("portrait and landscape previews keep controls in reach", async ({ page }) => {
  await page.setViewportSize(phone)
  await page.goto("/c/italy")
  await page.getByRole("button", { name: "Preview Lemon grove" }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  for (const viewport of [phone, { width: 568, height: 320 }, desktop]) {
    await page.setViewportSize(viewport)
    await capture(page, "preview")
    const { top, bottom } = await dialog.evaluate((element) => {
      const box = element.getBoundingClientRect()
      return { top: box.top, bottom: box.bottom }
    })
    expect(top).toBeGreaterThanOrEqual(0)
    expect(bottom).toBeLessThanOrEqual(viewport.height)
    await fits(dialog, viewport.width)
  }
  await page.setViewportSize(phone)
  const next = dialog.getByRole("button", { name: "Next file" })
  const top = await next.evaluate((button) => button.getBoundingClientRect().top)
  await page.keyboard.press("ArrowRight")
  await expect(dialog.getByRole("heading")).toHaveText("Marina Grande")
  await capture(page, "landscape")
  expect(await next.evaluate((button) => button.getBoundingClientRect().top)).toBeCloseTo(top, 0)
  await expect(dialog.getByRole("button", { name: "Close preview" })).toBeInViewport({ ratio: 1 })
})

test("the library fits bulk actions and lets readers expand long filenames", async ({ page }) => {
  await signIn(page, "designer")
  const client = page.request
  const name =
    "Screenshot_2026-12-31_160210_a_long_filename_from_a_screenshot_tool_with_no_spaces.webp"
  const upload = await client.post("/api/media", {
    multipart: {
      visibility: "public",
      file: { name, mimeType: "image/webp", buffer: await readFile("public/postcards/06435.webp") },
    },
  })
  expect(upload.status()).toBe(201)
  const { media } = await upload.json()
  let collectionId: string | undefined
  try {
    const created = await client.post("/api/collections", {
      data: {
        name: "Southern Italy",
        description: "Six days by the sea.",
        ids: [media.id],
        color: "mint",
      },
    })
    expect(created.status()).toBe(201)
    const { collection } = await created.json()
    collectionId = collection.id
    await page.goto(`/dashboard?collection=${collection.id}`)
    const btn = (label: string) => page.getByRole("button", { name: label, exact: true })
    await btn("Select").click()
    await btn("Select page").click()
    const selection = page.getByRole("group", { name: "Selection", exact: true })
    for (const viewport of [phone, tablet, desktop]) {
      await page.setViewportSize(viewport)
      await capture(page, "collection")
      await fits(selection, viewport.width)
      const actions = await Promise.all(
        ["ZIP", "Star", "Remove", "Add to collection"].map((label) =>
          btn(label).evaluate((el) => el.getBoundingClientRect().top),
        ),
      )
      expect(Math.max(...actions) - Math.min(...actions)).toBeLessThanOrEqual(1)
      const first = page.getByRole("link", { name: "All types", exact: true })
      const padding = await first.evaluate((tab) => {
        const range = document.createRange()
        range.selectNodeContents(tab)
        const text = range.getBoundingClientRect()
        const bounds = tab.getBoundingClientRect()
        return Math.min(text.left - bounds.left, bounds.right - text.right)
      })
      expect(padding).toBeGreaterThan(3)
    }
    await page.setViewportSize(phone)
    await page.goto(`/file/${media.id}`)
    const image = page.getByRole("img", { name })
    await expect(image).toHaveJSProperty("naturalWidth", 1024)
    await capture(page, "file")
    await expect(image).toBeInViewport({ ratio: 1 })
    await btn("Show full filename").click()
    const heading = page.getByRole("heading", { name })
    await fits(heading, phone.width)
    await btn("Collapse filename").click()
    await expect(image).toBeInViewport({ ratio: 1 })
  } finally {
    if (collectionId) await client.delete(`/api/collections/${collectionId}`)
    await client.delete(`/api/media/${media.id}`)
  }
})
