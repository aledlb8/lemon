import { test as base, expect, type Page } from "@playwright/test"
import { startTestApp, testPassword } from "../support/app"

type App = Awaited<ReturnType<typeof startTestApp>>

export const test = base.extend<object, { app: App }>({
  app: [
    async ({ browserName }, use) => {
      const app = await startTestApp(browserName === "webkit")
      try {
        await use(app)
      } finally {
        await app.stop()
      }
    },
    { scope: "worker", timeout: 120_000 },
  ],
  ignoreHTTPSErrors: async ({ app }, use) => use(app.origin.startsWith("https://")),
  baseURL: async ({ app }, use) => use(app.origin),
})

export { expect }

export async function signIn(page: Page, username: string, email = `${username}@example.test`) {
  await page.goto("/login")
  await page.getByLabel("Email or username").fill(username)
  await page.getByLabel("Password", { exact: true }).fill(testPassword)
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByRole("heading", { name: "All files", exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: email, exact: true })).toBeVisible()
}
