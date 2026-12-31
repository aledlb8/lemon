import { testInvite, testPassword } from "../support/app"
import { expect, signIn, test } from "./fixtures"

test("account forms keep credentials out of URLs before hydration", async ({ browser, app }) => {
  const context = await browser.newContext({ baseURL: app.origin, javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    for (const path of ["/login", "/register"]) {
      await page.goto(path)
      await expect(page.getByText("Enable JavaScript", { exact: false })).toBeVisible()
      await expect(page.locator("form")).toBeHidden()
      await expect(page.locator("form")).toHaveAttribute("method", "post")
    }
  } finally {
    await context.close()
  }
})

test("a phone user can register, edit the account, revoke other sessions and sign out", async ({
  page,
  browser,
  app,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/register")
  await page.getByLabel("Email", { exact: true }).fill("new@example.test")
  await page.getByLabel("Username", { exact: true }).fill("NewUser")
  await page.getByLabel("Password", { exact: true }).fill(testPassword)
  await page.getByLabel("Invite code").fill(testInvite)
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page.getByRole("heading", { name: "Your ShareX upload key" })).toBeVisible()
  await expect(page.getByLabel("Password")).toHaveCount(0)
  await expect(page.locator("code")).toHaveText(/^[a-f0-9]{48}$/)
  const firstConfig = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download config" }).click()
  expect((await firstConfig).suggestedFilename()).toBe("lemon.sxcu")
  await page.getByRole("link", { name: "Go to dashboard" }).click()
  await expect(page.getByRole("heading", { name: "All files" })).toBeVisible()
  await expect(page.getByRole("button", { name: "new@example.test" })).toBeVisible()

  const session = (await page.context().cookies()).find((cookie) => cookie.name === "lemon_session")
  expect(session).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" })
  const other = await browser.newContext({ baseURL: app.origin })
  try {
    const oldPage = await other.newPage()
    await signIn(oldPage, "newuser", "new@example.test")
    await page.getByRole("button", { name: "Open library menu" }).click()
    await page.getByRole("button", { name: "ShareX settings" }).click()
    await page.getByRole("button", { name: "private", exact: true }).click()
    await expect(page.getByRole("button", { name: "private", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    await page.keyboard.press("Escape")
    await page.keyboard.press("Escape")
    await page.getByRole("button", { name: "new@example.test" }).click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toContainText("private")
    await dialog.getByRole("button", { name: "Edit username" }).click()
    await dialog.getByLabel("New username").fill("Updated-name")
    await dialog.getByRole("button", { name: "Save username" }).click()
    await expect(dialog.getByText("updated-name", { exact: true })).toBeVisible()
    await dialog.getByRole("button", { name: "Change password" }).click()
    await dialog.getByLabel("Current password").fill(testPassword)
    await dialog.getByLabel("New password", { exact: true }).fill("Changed-passphrase-01")
    await dialog.getByLabel("Confirm new password").fill("Changed-passphrase-01")
    await dialog.getByRole("button", { name: "Update password" }).click()
    await expect(dialog.getByRole("button", { name: "Change password" })).toBeVisible()
    expect((await other.request.get("/api/user/settings")).status()).toBe(401)
    const updated = await page.request.get("/api/user/settings")
    expect(updated.status()).toBe(200)
    expect((await updated.json()).user.username).toBe("updated-name")
    expect((await page.request.get("/api/admin/users")).status()).toBe(403)
    await dialog.getByRole("button", { name: "Close" }).click()
    await page.getByRole("button", { name: "Open library menu" }).click()
    await page.getByRole("button", { name: "Sign out" }).click()
    await expect(page).toHaveURL(`${app.origin}/login`)
    expect((await page.request.get("/api/user/settings")).status()).toBe(401)
  } finally {
    await other.close()
  }
})

test("network failures leave forms and visibility controls usable", async ({ page }) => {
  await page.route("**/api/auth/login", (route) => route.abort(), { times: 1 })
  await page.goto("/login")
  await page.getByLabel("Email or username").fill("author")
  await page.getByLabel("Password", { exact: true }).fill(testPassword)
  const submit = page.getByRole("button", { name: "Sign in" })
  await submit.click()
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Could not connect")
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page.getByRole("heading", { name: "All files" })).toBeVisible()
  await expect(page.getByRole("button", { name: "author@example.test" })).toBeVisible()
  await page.getByRole("button", { name: "ShareX settings" }).click()
  await page.route("**/api/user/settings", (route) =>
    route.fulfill({ status: 503, json: { error: "Test unavailable" } }),
  )
  const control = page.getByRole("button", { name: "private", exact: true })
  await control.click()
  await expect(page.getByText("Test unavailable")).toBeVisible()
  await expect(control).toBeEnabled()
  await expect(control).toHaveAttribute("aria-pressed", "false")
})

test("downloading a displayed key again does not rotate it", async ({ page }) => {
  await signIn(page, "admin")
  await page.getByRole("button", { name: "ShareX settings" }).click()
  const download = page.getByRole("button", { name: "Download config" })
  let rotations = 0
  page.on("request", (req) => {
    if (req.url().endsWith("/api/sharex-config") || req.url().endsWith("/api/user/upload-key"))
      rotations++
  })
  await download.click()
  const dialog = page.getByRole("alertdialog")
  await expect(dialog).toContainText("disables the previous one")
  await dialog.getByRole("button", { name: "Cancel" }).click()
  expect(rotations).toBe(0)
  await download.click()
  const first = page.waitForEvent("download")
  await dialog.getByRole("button", { name: "Generate and download" }).click()
  expect((await first).suggestedFilename()).toBe("lemon.sxcu")
  await expect(page.getByRole("button", { name: "Copy upload key" })).toBeVisible()
  const again = page.waitForEvent("download")
  await download.click()
  expect((await again).suggestedFilename()).toBe("lemon.sxcu")
  expect(rotations).toBe(1)
})
