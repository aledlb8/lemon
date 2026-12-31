import { test as base, expect, type Page } from "@playwright/test"
import { startTestApp, testPassword } from "../support/app"

type App = Awaited<ReturnType<typeof startTestApp>>

export const test = base.extend<object, { app: App }>({
  app: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright requires destructuring for fixtures without dependencies.
    async ({}, use) => {
      const app = await startTestApp()
      try {
        await use(app)
      } finally {
        await app.stop()
      }
    },
    { scope: "worker", timeout: 120_000 },
  ],
  baseURL: async ({ app }, use) => use(app.origin),
})

export { expect }

export async function signIn(page: Page, username: string) {
  await page.goto("/login")
  await page.getByLabel("Email or username").fill(username)
  await page.getByLabel("Password", { exact: true }).fill(testPassword)
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByRole("heading", { name: `Welcome back, ${username}` })).toBeVisible()
}
