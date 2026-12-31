import { readFile } from "node:fs/promises"
import type { APIRequestContext, Page } from "@playwright/test"
import sharp from "sharp"
import type { MediaItem, Visibility } from "@/lib/contracts"
import type { CollectionSummary, LibraryItem } from "@/lib/library"
import { testPassword } from "../support/app"
import { expect, signIn, test } from "./fixtures"

async function sample(name: string) {
  const buffer = await sharp({
    create: { width: 480, height: 240, channels: 3, background: "#722071" },
  })
    .png()
    .toBuffer()
  return { buffer, name, mimeType: "image/png" }
}

async function upload(client: APIRequestContext, name: string, visibility: Visibility) {
  const result = await client.post("/api/media", {
    multipart: { visibility, file: await sample(name) },
  })
  expect(result.status(), await result.text()).toBe(201)
  return (await result.json()).media as MediaItem
}

async function library(client: APIRequestContext): Promise<LibraryItem[]> {
  const result = await client.get("/api/media")
  expect(result.ok()).toBe(true)
  return (await result.json()).media
}

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true })
}

async function action(page: Page, name: string, command: string) {
  await button(page, `Actions for ${name}`).click()
  await page.getByRole("menuitem", { name: command, exact: true }).click()
}

async function cleanup(client: APIRequestContext) {
  for (const item of await library(client)) {
    expect((await client.delete(`/api/media/${item.id}`)).ok()).toBe(true)
  }
  const { collections }: { collections: CollectionSummary[] } = await (
    await client.get("/api/collections")
  ).json()
  for (const item of collections) {
    expect((await client.delete(`/api/collections/${item.id}`)).ok()).toBe(true)
  }
}

test("reviewing, retrying and organizing a browser batch never rotates the ShareX key", async ({
  page,
  request,
  app,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await signIn(page, "curator")
  const client = page.request
  const key = await client.post("/api/user/upload-key")
  const { uploadKey } = await key.json()
  expect(uploadKey).toHaveLength(48)
  const baseline = app.files.size
  try {
    await button(page, "Upload").click()
    const dialog = page.getByRole("dialog")
    await dialog
      .getByLabel("Choose files")
      .setInputFiles([await sample("first.png"), await sample("second.png")])
    await dialog.getByRole("button", { name: "private", exact: true }).click()
    await expect(dialog).toContainText("Hidden from your public profile")
    expect(app.files.size).toBe(baseline)
    let calls = 0
    await page.route("**/api/media", async (route) => {
      if (route.request().method() === "POST" && ++calls === 2)
        await route.fulfill({ status: 503, json: { error: "Test interruption" } })
      else await route.continue()
    })
    await button(page, "Upload 2 files").click()
    await expect(dialog).toContainText("Test interruption")
    await expect(dialog.getByRole("button", { name: "public", exact: true })).toBeDisabled()
    expect(app.files.size).toBe(baseline + 1)
    await button(page, "Retry remaining").click()
    await expect(dialog).toContainText("2 files saved")
    await button(page, "Done").click()
    expect(calls).toBe(3)
    expect(app.files.size).toBe(baseline + 2)
    const files = await library(client)
    expect(files.map((item) => item.originalName).sort()).toEqual(["first.png", "second.png"])
    expect(files.every((item) => item.visibility === "private")).toBe(true)
    await button(page, "Star first.png").click()
    await expect(button(page, "Unstar first.png")).toBeVisible()
    await button(page, "Open library menu").click()
    await page.getByRole("link", { name: "Starred", exact: true }).click()
    await expect(button(page, "Preview first.png")).toBeVisible()
    await expect(button(page, "Preview second.png")).toHaveCount(0)
    await action(page, "first.png", "Notes & tags")
    await page.getByLabel("Private note").fill("A quiet shoreline")
    await page.getByLabel("Tags", { exact: true }).fill("Coast, italy, coast")
    await button(page, "Save details").click()
    await expect(button(page, "#coast")).toBeVisible()
    await page.keyboard.press("/")
    const search = page.getByRole("textbox", { name: "Search files, tags and notes" })
    await expect(search).toBeFocused()
    await search.fill("shoreline")
    await search.press("Enter")
    await expect(page).toHaveURL(/starred=1&q=shoreline/)
    await page.reload()
    await expect(search).toHaveValue("shoreline")
    await expect(button(page, "Preview first.png")).toBeVisible()
    await page.getByLabel("Filter by visibility").selectOption("public")
    await expect(page.getByText("No matching files")).toBeVisible()
    await page.getByRole("link", { name: "Clear filters" }).click()
    await expect(button(page, "Preview second.png")).toBeVisible()
    const sharex = await request.post("/api/upload", {
      headers: { "X-Upload-Key": uploadKey },
      multipart: { file: await sample("sharex.png") },
    })
    expect(sharex.ok()).toBe(true)
    expect((await sharex.json()).visibility).toBe("public")
    await page.goto("/u/curator")
    await expect(button(page, "Preview first.png")).toBeVisible()
    await page.getByRole("link", { name: "View as visitor" }).click()
    await expect(page.getByText("Visitor preview")).toBeVisible()
    await expect(button(page, "Preview first.png")).toHaveCount(0)
    await expect(button(page, "Preview sharex.png")).toBeVisible()
    expect(await (await request.get("/u/curator?view=private")).text()).not.toContain("first.png")
  } finally {
    await cleanup(client)
  }
})

test("a shared collection only reveals current public items and can be revoked, edited or deleted", async ({
  page,
  request,
  app,
}) => {
  await signIn(page, "curator")
  const owner = page.request
  try {
    const visible = await upload(owner, "coast.png", "public")
    const hidden = await upload(owner, "draft.png", "private")
    const organized = await owner.patch("/api/media", {
      data: {
        action: "details",
        id: visible.id,
        note: "hidden-memo-813",
        tags: ["hidden-tag-312"],
      },
    })
    expect(organized.ok()).toBe(true)
    await page.reload()
    await button(page, "Select").click()
    await button(page, "Select page").click()
    await expect(page.getByRole("group", { name: "Selection", exact: true })).toContainText(
      "2 selected",
    )
    await button(page, "Add to collection").click()
    const modal = page.getByRole("dialog")
    await modal.getByLabel("Name", { exact: true }).fill("Postcards")
    await modal.getByLabel("Description").fill("My trip")
    await button(page, "lilac").click()
    await button(page, "Create collection").click()
    await expect(page.getByRole("heading", { name: "Postcards" })).toBeVisible()
    await expect(page.getByText("My trip")).toBeVisible()
    await button(page, "Share").click()
    await expect(modal).toContainText("1 public · 1 private file hidden")
    await button(page, "Create link").click()
    const link = modal.getByLabel("Collection link")
    await expect(link).toHaveValue(/\/c\/[a-f0-9]{36}$/)
    const first = await link.inputValue()
    expect(first.startsWith(`${app.origin}/c/`)).toBe(true)
    const shared = await request.get(first)
    expect(shared.status()).toBe(200)
    const html = await shared.text()
    expect(html).toContain(visible.originalName)
    for (const secret of [
      hidden.originalName,
      hidden.id,
      "hidden-tag-312",
      "hidden-memo-813",
      "blobUrl",
      "blobPathname",
    ])
      expect(html).not.toContain(secret)
    expect(
      (await owner.patch(`/api/media/${visible.id}`, { data: { visibility: "private" } })).ok(),
    ).toBe(true)
    expect(await (await request.get(first)).text()).not.toContain(visible.originalName)
    expect(
      (await owner.patch(`/api/media/${visible.id}`, { data: { visibility: "public" } })).ok(),
    ).toBe(true)
    await button(page, "Disable link").click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Disable link" }).click()
    await expect(button(page, "Create link")).toBeEnabled()
    expect((await request.get(first)).status()).toBe(404)
    await button(page, "Create link").click()
    await expect(link).toHaveValue(/\/c\/[a-f0-9]{36}$/)
    const second = await link.inputValue()
    expect(second).not.toBe(first)
    expect((await request.get(first)).status()).toBe(404)
    await page.keyboard.press("Escape")
    await button(page, "Edit collection").click()
    await modal.getByLabel("Name", { exact: true }).fill("Final picks")
    await button(page, "Save changes").click()
    await expect(page.getByRole("heading", { name: "Final picks" })).toBeVisible()
    expect(await (await request.get(second)).text()).toContain("Final picks")
    await action(page, hidden.originalName, "Remove from collection")
    await expect(button(page, "Preview draft.png")).toHaveCount(0)
    expect(await library(owner)).toHaveLength(2)
    await button(page, "Edit collection").click()
    await button(page, "Delete collection").click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete collection" }).click()
    await expect(page.getByRole("heading", { name: "All files" })).toBeVisible()
    expect((await request.get(second)).status()).toBe(404)
    await expect(button(page, "Preview draft.png")).toBeVisible()
    await expect(button(page, "Preview coast.png")).toBeVisible()
  } finally {
    await cleanup(owner)
  }
})

test("session uploads and collection writes reject missing, cross-origin and foreign access", async ({
  page,
  request,
}) => {
  const owner = page.request
  const file = await sample("test.png")
  expect((await request.post("/api/media", { multipart: { file } })).status()).toBe(401)
  expect((await request.get("/api/collections")).status()).toBe(401)
  expect(
    (
      await owner.post("/api/auth/login", {
        data: { identifier: "curator", password: testPassword },
      })
    ).ok(),
  ).toBe(true)
  expect(
    (
      await request.post("/api/auth/login", {
        data: { identifier: "designer", password: testPassword },
      })
    ).ok(),
  ).toBe(true)
  const headers = { origin: "https://another.example" }
  expect((await owner.post("/api/media", { headers, multipart: { file } })).status()).toBe(403)
  expect(
    (await owner.post("/api/media", { multipart: { file, visibility: "invalid" } })).status(),
  ).toBe(400)
  try {
    const item = await upload(owner, "private.png", "private")
    const result = await owner.post("/api/collections", {
      data: { name: "Only mine", ids: [item.id] },
    })
    expect(result.status()).toBe(201)
    const { collection } = await result.json()
    const path = `/api/collections/${collection.id}`
    const data = { action: "share", enabled: true }
    expect((await owner.patch(path, { data })).status()).toBe(409)
    expect((await request.patch(path, { data })).status()).toBe(404)
    expect((await request.delete(path)).status()).toBe(404)
    expect((await request.get(`/api/media?collection=${collection.id}`)).status()).toBe(404)
    expect(
      (
        await request.post("/api/collections", { data: { name: "Wrong owner", ids: [item.id] } })
      ).status(),
    ).toBe(404)
    expect(
      (
        await request.patch("/api/media", {
          data: { action: "favorite", ids: [item.id], favorite: true },
        })
      ).status(),
    ).toBe(404)
    expect((await request.get(`/studio?file=${item.id}`)).status()).toBe(404)
    expect((await owner.delete(`/api/media/${item.id}`)).status()).toBe(200)
    const after = await owner.get("/api/collections")
    expect((await after.json()).collections).toEqual([
      expect.objectContaining({ name: "Only mine", count: 0, shareToken: null }),
    ])
  } finally {
    await cleanup(owner)
  }
})

test("a guest can download public picks as a ZIP and missing files never yield a partial archive", async ({
  page,
  request,
}) => {
  const owner = request
  expect(
    (
      await owner.post("/api/auth/login", {
        data: { identifier: "curator", password: testPassword },
      })
    ).ok(),
  ).toBe(true)
  try {
    const one = await upload(owner, "cover.png", "public")
    const two = await upload(owner, "studio.png", "public")
    const secret = await upload(owner, "secret.png", "private")
    const created = await owner.post("/api/collections", {
      data: { name: "My picks", ids: [one.id, two.id, secret.id] },
    })
    const { collection } = await created.json()
    const shared = await owner.patch(`/api/collections/${collection.id}`, {
      data: { action: "share", enabled: true },
    })
    const { shareToken } = (await shared.json()).collection
    const downloads: string[] = []
    page.on("request", (req) => {
      if (req.url().endsWith("/download")) downloads.push(req.url())
    })
    await page.goto(`/c/${shareToken}`)
    await button(page, "Select files").click()
    await button(page, "Select cover.png").click()
    await expect(page.getByText("1 selected")).toBeVisible()
    const zip = page.waitForEvent("download")
    await button(page, "Download ZIP").click()
    const saved = await zip
    expect(saved.suggestedFilename()).toBe("My picks.zip")
    const bytes = await readFile(await saved.path())
    expect(bytes.readUInt32LE(0)).toBe(0x04034b50)
    expect(bytes.includes("cover.png")).toBe(true)
    expect(bytes.includes("studio.png")).toBe(false)
    expect(bytes.includes("secret.png")).toBe(false)
    expect(bytes.includes((await sample("cover.png")).buffer)).toBe(true)
    expect(downloads).toHaveLength(1)
    await button(page, "Cancel").click()
    expect(
      (await owner.patch(`/api/media/${one.id}`, { data: { visibility: "private" } })).ok(),
    ).toBe(true)
    const unexpected: string[] = []
    page.on("download", (file) => unexpected.push(file.suggestedFilename()))
    await button(page, "Download ZIP").click()
    await expect(
      page.getByText("Couldn’t download cover.png. Refresh and try again."),
    ).toBeVisible()
    expect(unexpected).toHaveLength(0)
    expect(downloads.some((url) => url.includes(secret.id))).toBe(false)
  } finally {
    await cleanup(owner)
  }
})

test("drop and paste require review, and retrying collection membership reuses the upload", async ({
  page,
}) => {
  await signIn(page, "curator")
  const owner = page.request
  try {
    await button(page, "New collection").click()
    await page.getByLabel("Name", { exact: true }).fill("Website drafts")
    await button(page, "Create collection").click()
    await expect(page.getByRole("heading", { name: "Website drafts" })).toBeVisible()
    const send = (method: "paste" | "drop", target: "input" | "main" = "main") =>
      page.evaluate(
        ({ method, target }) => {
          const transfer = new DataTransfer()
          transfer.items.add(new File(["Hello Lemon"], `${method}.txt`, { type: "text/plain" }))
          const event = new Event(method, { bubbles: true, cancelable: true })
          Object.defineProperty(event, method === "paste" ? "clipboardData" : "dataTransfer", {
            value: transfer,
          })
          const element =
            target === "input"
              ? document.querySelector("search input")
              : document.querySelector("main")
          return element?.dispatchEvent(event)
        },
        { method, target },
      )
    expect(await send("paste", "input")).toBe(true)
    await expect(page.getByRole("dialog")).toHaveCount(0)
    expect(await send("drop")).toBe(false)
    await expect(page.getByRole("dialog")).toContainText("drop.txt")
    await button(page, "Cancel").click()
    expect(await send("paste")).toBe(false)
    await expect(page.getByRole("dialog")).toContainText("paste.txt")
    expect(await library(owner)).toHaveLength(0)
    await page.route(
      "**/api/collections/*",
      (route) => route.fulfill({ status: 503, json: { error: "Try linking again." } }),
      { times: 1 },
    )
    await button(page, "Upload 1 file").click()
    await expect(page.getByRole("dialog")).toContainText("Saved to All files. Try linking again.")
    const [first] = await library(owner)
    expect(first?.originalName).toBe("paste.txt")
    await button(page, "Retry remaining").click()
    await button(page, "Done").click()
    await expect(page.getByRole("link", { name: "paste.txt", exact: true })).toBeVisible()
    expect((await library(owner)).map((item) => item.id)).toEqual([first?.id])
    await action(page, "paste.txt", "Remove from collection")
    await expect(page.getByText("This collection is empty")).toBeVisible()
    await page.getByRole("link", { name: "Browse library" }).click()
    await action(page, "paste.txt", "Add to collection")
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Website drafts/ })
      .click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await page.getByRole("link", { name: "Website drafts", exact: true }).click()
    await expect(page.getByRole("link", { name: "paste.txt", exact: true })).toBeVisible()
  } finally {
    await cleanup(owner)
  }
})
