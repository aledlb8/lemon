import type { APIRequestContext } from "@playwright/test"
import { testPassword } from "../support/app"
import { expect, test } from "./fixtures"

async function login(client: APIRequestContext, identifier: string) {
  const response = await client.post("/api/auth/login", {
    data: { identifier, password: testPassword },
  })
  expect(response.status()).toBe(200)
  expect(response.headers()["cache-control"]).toContain("no-store")
  const { user } = await response.json()
  expect(user.username).toBe(identifier)
  expect(user).not.toHaveProperty("passwordHash")
  expect(user).not.toHaveProperty("uploadKeyHash")
}

test("redirects and unknown resources use their HTTP status before streaming", async ({
  request,
  page,
}) => {
  const dashboard = await request.get("/dashboard", { maxRedirects: 0 })
  expect.soft(dashboard.status()).toBe(307)
  expect.soft(dashboard.headers().location).toMatch(/\/login$/)
  for (const path of ["/u/missing", "/file/000000000000000000000000", "/file/invalid"]) {
    expect.soft((await request.get(path)).status(), path).toBe(404)
  }
  await page.goto("/file/000000000000000000000000")
  await expect(page.getByRole("heading", { name: "File unavailable" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Download" })).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Back to Lemon" })).toHaveAttribute("href", "/")
})

test("malformed payloads and IDs are client errors with predictable responses", async ({
  request,
}) => {
  for (const [data, status] of [
    ["{", 400],
    [" ".repeat(16 * 1024 + 1), 413],
  ] as const) {
    const response = await request.post("/api/auth/login", {
      headers: { "Content-Type": "application/json" },
      data,
    })
    expect(response.status()).toBe(status)
    expect(response.headers()["cache-control"]).toContain("no-store")
    expect(await response.json()).toEqual({ error: expect.any(String) })
  }
  expect((await request.get("/api/media/invalid/preview")).status()).toBe(400)
  expect((await request.get("/api/media")).status()).toBe(401)
  expect((await request.get("/api/admin/invites")).status()).toBe(401)
})

test("upload clients can use a header or form key and private access is scoped by account", async ({
  page,
  request,
  app,
}) => {
  const owner = page.request
  await login(owner, "sender")
  await login(request, "reader")
  const { uploadKey } = await (await owner.post("/api/user/upload-key")).json()
  expect(
    (await owner.post("/api/user/settings", { data: { defaultVisibility: "private" } })).ok(),
  ).toBe(true)
  const file = { name: "budget.txt", mimeType: "text/plain", buffer: Buffer.from("example") }
  const response = await request.post(`/api/upload?key=${uploadKey}`, { multipart: { file } })
  expect(response.status()).toBe(401)

  const clients = [
    () =>
      request.post("/api/upload", {
        headers: { Authorization: `Bearer ${uploadKey}` },
        multipart: { file },
      }),
    () => request.post("/api/upload", { multipart: { file, key: uploadKey } }),
  ]
  for (const send of clients) {
    const upload = await send()
    expect(upload.status()).toBe(200)
    const { id, url, visibility } = await upload.json()
    expect(visibility).toBe("private")
    const path = `/api/media/${id}`
    expect((await request.get(`${path}/download`)).status()).toBe(403)
    expect((await request.patch(path, { data: { visibility: "public" } })).status()).toBe(403)
    expect((await request.delete(path)).status()).toBe(403)
    expect(await (await request.get(url)).text()).not.toContain(file.name)
    expect(await (await request.get("/u/sender")).text()).not.toContain(file.name)
    const list = await (await owner.get("/api/media?limit=1")).json()
    expect(list.pagination).toEqual({ page: 1, pageSize: 1, total: 1 })
    expect(list.media[0]).toMatchObject({ id, originalName: file.name, visibility })
    expect(list.media[0]).not.toHaveProperty("blobUrl")
    expect((await owner.delete(path)).status()).toBe(200)
  }
  expect(app.files.size).toBe(0)
})
