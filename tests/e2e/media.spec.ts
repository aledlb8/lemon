import type { APIRequestContext } from "@playwright/test"
import sharp from "sharp"
import { MAX_FILE_SIZE } from "@/lib/media"
import { expect, signIn, test } from "./fixtures"

async function sendFile(
  client: APIRequestContext,
  key: string,
  file: Buffer,
  name: string,
  format = "json",
) {
  return client.post(`/api/upload?format=${format}`, {
    headers: { "X-Upload-Key": key, "X-Real-IP": "192.0.2.12" },
    multipart: { file: { name, mimeType: "image/png", buffer: file } },
  })
}

test("private uploads, previews, byte ranges, sharing and deletion", async ({
  page,
  request,
  app,
}) => {
  await signIn(page, "author")
  const owner = page.request
  const origin = app.origin
  const settings = await owner.post("/api/user/settings", {
    data: { defaultVisibility: "private" },
  })
  expect(settings.status()).toBe(200)
  const rotation = await owner.post("/api/user/upload-key")
  const { uploadKey } = await rotation.json()
  expect(uploadKey).toHaveLength(48)

  const png = await sharp({
    create: { width: 800, height: 450, channels: 3, background: "#ebaa32" },
  })
    .png()
    .toBuffer()
  const response = await sendFile(request, uploadKey, png, "lemon.png")
  expect(response.status(), await response.text()).toBe(200)
  const { id, url, visibility } = await response.json()
  expect(visibility).toBe("private")
  expect(url).toBe(`${origin}/file/${id}`)
  expect(app.files.size).toBe(1)
  const api = `/api/media/${id}`
  for (const path of ["download", "preview", "og"]) {
    const hidden = await request.get(`${api}/${path}`)
    expect(hidden.status()).toBe(403)
  }

  const file = await owner.get(`${api}/download`)
  expect(file.status(), await file.text()).toBe(200)
  expect(await file.body()).toEqual(png)
  expect(file.headers()["content-disposition"]).toBe('attachment; filename="lemon.png"')
  expect(file.headers()["cache-control"]).toContain("no-store")
  expect(file.headers()["x-content-type-options"]).toBe("nosniff")
  const partial = await owner.get(`${api}/preview`, { headers: { Range: "bytes=0-9" } })
  expect(partial.status()).toBe(206)
  expect(await partial.body()).toEqual(png.subarray(0, 10))
  const thumb = await owner.get(`${api}/preview?size=thumb`)
  expect(thumb.headers()["content-type"]).toBe("image/webp")
  expect((await sharp(await thumb.body()).metadata()).width).toBe(640)
  expect(
    (await owner.get(`${api}/download`, { headers: { Range: "bytes=9999999-" } })).status(),
  ).toBe(416)
  expect((await owner.patch(api, { data: {} })).status()).toBe(400)
  expect(
    (
      await owner.patch(api, {
        data: { visibility: "public" },
        headers: { origin: "https://other.example" },
      })
    ).status(),
  ).toBe(403)

  await page.reload()
  await page.getByRole("button", { name: "ShareX settings" }).click()
  await expect(page.getByRole("button", { name: "private", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Preview lemon.png" }).click()
  const preview = page.getByRole("dialog")
  await expect(preview).toBeVisible()
  await expect(preview.getByRole("img", { name: "lemon.png" })).toHaveJSProperty("complete", true)
  await expect(preview.getByRole("img", { name: "lemon.png" })).toHaveJSProperty(
    "naturalWidth",
    800,
  )
  await page.keyboard.press("Escape")
  await expect(preview).toHaveCount(0)

  await page.getByRole("button", { name: "Actions for lemon.png" }).click()
  await page.getByRole("menuitem", { name: "Make public" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Make public" }).click()
  await expect(page.getByLabel("Files").getByText("public", { exact: true })).toBeVisible()
  const publicFile = await request.get(url)
  const markup = await publicFile.text()
  expect(markup).toContain(`${origin}${api}/og`)
  expect(markup).not.toContain("blobPathname")
  expect(markup).not.toContain("blobUrl")
  expect((await request.get(`${api}/og`)).status()).toBe(200)
  expect((await request.delete(api)).status()).toBe(401)
  const profile = await request.get("/u/author")
  expect(await profile.text()).toContain("lemon.png")

  const [entry] = app.files
  if (!entry) throw new Error("Missing uploaded test file")
  const [pathname, stored] = entry
  app.files.delete(pathname)
  try {
    expect((await request.get(`${api}/download`)).status()).toBe(404)
    await page.reload()
    await page.getByRole("button", { name: "Preview lemon.png" }).click()
    await expect(preview.getByText("Preview unavailable")).toBeVisible()
    await expect(preview.getByRole("link", { name: "Check file availability" })).toHaveAttribute(
      "href",
      new URL(url).pathname,
    )
    await page.keyboard.press("Escape")
  } finally {
    app.files.set(pathname, stored)
  }

  expect((await owner.patch(api, { data: { visibility: "private" } })).status()).toBe(200)
  expect((await request.get(`${api}/og`)).status()).toBe(403)
  expect(await (await request.get("/u/author")).text()).not.toContain("lemon.png")
  expect(await (await request.get(url)).text()).not.toContain("lemon.png")
  await page.reload()
  await page.getByRole("button", { name: "Actions for lemon.png" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Cancel" }).click()
  const actions = page.getByRole("button", { name: "Actions for lemon.png" })
  await expect(actions).toBeFocused()
  await actions.click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete file" }).click()
  await expect(page.getByText("No uploads yet")).toBeVisible()
  expect((await owner.get(`${api}/download`)).status()).toBe(404)
  expect(app.files.size).toBe(0)
  await owner.post("/api/user/settings", { data: { defaultVisibility: "public" } })
})

test("ShareX text responses, key rotation and non-previewable downloads", async ({
  page,
  request,
  app,
}) => {
  await signIn(page, "admin")
  const owner = page.request
  expect((await owner.get("/api/sharex-config")).status()).toBe(405)
  const config = await owner.post("/api/sharex-config")
  expect(config.headers()["content-disposition"]).toContain("lemon.sxcu")
  const { Headers, RequestURL } = await config.json()
  expect(RequestURL).toBe(`${app.origin}/api/upload?format=text`)
  const key = Headers["X-Upload-Key"]
  const bytes = Buffer.from("Plain text, despite the claimed image type.")
  const response = await sendFile(request, key, bytes, "report.txt", "text")
  const url = await response.text()
  expect(response.status(), url).toBe(200)
  expect(url).toMatch(/\/file\/[a-f0-9]{24}$/)
  const api = `/api/media/${url.split("/").pop()}`
  expect((await request.get(`${api}/preview`)).status()).toBe(415)
  expect((await request.get(`${api}/og`)).status()).toBe(415)
  const file = await request.get(`${api}/download`)
  expect(file.headers()["content-type"]).toBe("application/octet-stream")
  expect(await file.body()).toEqual(bytes)
  await page.goto(url)
  await expect(page.getByRole("heading", { name: "report.txt" })).toBeVisible()
  const download = page.waitForEvent("download")
  await page.getByRole("link", { name: "Download" }).click()
  expect((await download).suggestedFilename()).toBe("report.txt")
  expect((await sendFile(request, key, Buffer.alloc(MAX_FILE_SIZE + 1), "big.png")).status()).toBe(
    413,
  )
  expect((await sendFile(request, key, Buffer.alloc(0), "empty.png")).status()).toBe(400)
  expect((await owner.post("/api/user/upload-key")).status()).toBe(200)
  expect((await sendFile(request, key, bytes, "report.txt")).status()).toBe(401)
  expect((await owner.delete(api)).status()).toBe(200)
})
