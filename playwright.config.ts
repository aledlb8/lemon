import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 90_000,
  expect: { timeout: 25_000 },
  reporter: "list",
  use: {
    browserName: "chromium",
    viewport: { width: 1366, height: 900 },
    trace: process.env.CI ? "retain-on-failure" : "off",
    screenshot: "only-on-failure",
  },
})
