import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import { expect, signIn, test } from "./fixtures"

async function checkPage(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow, page.url()).toBeLessThanOrEqual(0)
  for (const table of await page.getByRole("table").all()) {
    const clipped = await table.evaluate(
      (element) => element.scrollWidth > (element.parentElement?.clientWidth ?? 0),
    )
    expect(clipped, "Table actions should fit without horizontal scrolling").toBe(false)
  }
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze()
  const failures = result.violations.map(({ id, nodes }) => ({
    id,
    targets: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }))
  expect(failures, page.url()).toEqual([])
}

test("public pages and setup instructions fit small screens and pass accessibility checks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/")
  await checkPage(page)
  await page.getByRole("button", { name: "Self-host" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await checkPage(page)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Self-host" })).toBeFocused()
  await page.goto("/register")
  await checkPage(page)
  await page.goto("/login")
  await checkPage(page)
})

test("dashboard and admin screens meet accessibility and mobile layout checks", async ({
  page,
}) => {
  await signIn(page, "admin")
  await checkPage(page)
  await page.setViewportSize({ width: 360, height: 800 })
  await checkPage(page)
  await page.getByRole("button", { name: "admin@example.test" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await checkPage(page)
  await page.keyboard.press("Escape")
  await page.goto("/admin/users")
  await expect(page.getByRole("table")).toBeVisible()
  await checkPage(page)
  await page.goto("/admin/invites")
  await expect(page.getByRole("heading", { name: "Invite management" })).toBeVisible()
  await checkPage(page)
})

test("Studio, the sample collection and upload controls support compact screens and both themes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/studio")
  await expect(page.locator("canvas")).toBeVisible()
  await checkPage(page)
  const theme = page.getByRole("button", { name: "Switch color theme" })
  const changingColors = await theme.evaluate((button: HTMLButtonElement) => {
    button.click()
    // Read in the same frame. A later scan can miss a low-contrast intermediate palette.
    return document
      .getAnimations()
      .flatMap((animation) =>
        animation instanceof CSSTransition && animation.transitionProperty.endsWith("color")
          ? [animation.transitionProperty]
          : [],
      )
  })
  expect(changingColors).toEqual([])
  await page.getByRole("button", { name: "Text", exact: true }).click()
  await checkPage(page)
  await page.goto("/c/italy")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
  await checkPage(page)
  await page.getByRole("button", { name: "Preview Lemon grove" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await checkPage(page)
  await page.keyboard.press("Escape")
  await signIn(page, "curator")
  await checkPage(page)
  await page.getByRole("button", { name: "Upload", exact: true }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await checkPage(page)
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Open library menu" }).click()
  await page.getByRole("button", { name: "New collection" }).click()
  await expect(page.getByRole("textbox", { name: "Name", exact: true })).toBeVisible()
  await checkPage(page)
})
