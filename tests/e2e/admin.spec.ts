import { expect, signIn, test } from "./fixtures"

test("administrators can create, revoke and gift invites and send an invite wave", async ({
  page,
}) => {
  await signIn(page, "admin")
  await page.getByRole("link", { name: "Invites", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Invite management" })).toBeVisible()
  const rows = page.locator("tbody tr")
  const count = await rows.count()
  await page.getByRole("button", { name: "Create invite" }).click()
  await expect(rows).toHaveCount(count + 1)
  await rows.first().getByRole("button", { name: "Delete invite" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete invite" }).click()
  await expect(rows).toHaveCount(count)
  await page.getByRole("button", { name: "Gift to user" }).click()
  await page.getByLabel("Username").fill("AUTHOR")
  await page.getByLabel("Invites per user").fill("2")
  await page.getByRole("button", { name: "Gift invites", exact: true }).click()
  await expect(rows).toHaveCount(count + 2)
  await expect(rows.first()).toContainText("@author")
  await page.getByRole("button", { name: "Invite wave" }).click()
  await page.getByRole("button", { name: "Send wave" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect.poll(() => rows.count()).toBeGreaterThan(count + 2)
  const result = await page.request.get("/api/admin/invites")
  expect((await result.json()).pagination.total).toBe(await rows.count())
})

test("suspension revokes existing sessions even after restoring an account", async ({
  page,
  browser,
  app,
}) => {
  const member = await browser.newContext({ baseURL: app.origin })
  try {
    await signIn(await member.newPage(), "author")
    await signIn(page, "admin")
    await page.getByRole("link", { name: "Users", exact: true }).click()
    await expect(page.getByRole("heading", { name: "User management" })).toBeVisible()
    const row = page.getByRole("row").filter({ hasText: "author@example.test" })
    await row.getByRole("button", { name: "Ban user", exact: true }).click()
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Ban user", exact: true })
      .click()
    await expect(row).toContainText("Banned")
    expect((await member.request.get("/api/user/settings")).status()).toBe(401)
    await row.getByRole("button", { name: "Unban user" }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Unban user" }).click()
    await expect(row.getByRole("button", { name: "Ban user", exact: true })).toBeVisible()
    expect((await member.request.get("/api/user/settings")).status()).toBe(401)
  } finally {
    await member.close()
  }
})
