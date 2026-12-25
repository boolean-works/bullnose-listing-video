import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { approve, field, formats, makeAndDownload, ready, tab } from "./helpers"

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]
async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([])
}

for (const path of ["/", "/how-it-works", "/studio", "/no-such-page"]) {
  test(`axe: ${path}`, async ({ page }) => {
    await ready(page, path)
    await axe(page)
  })
}

test("axe: studio script step with a blocked caption", async ({ page }) => {
  await ready(page, "/studio")
  await tab(page, /Script/)
  await field(page, "Caption for scene 2", "textarea").fill("Guaranteed capital growth")
  await expect(page.getByText(/problems? to fix before it can be approved/)).toBeVisible()
  await axe(page)
})

test("axe: studio own listing and look steps", async ({ page }) => {
  await ready(page, "/studio")
  await page.locator("wa-radio").filter({ hasText: "Your own listing" }).click()
  await expect(page.getByText("Drop photos here")).toBeVisible()
  await axe(page)
  await tab(page, /Look/)
  await axe(page)
})

test("axe: studio with a finished video", async ({ page }) => {
  await ready(page, "/studio")
  await approve(page)
  await tab(page, /Video/)
  await formats(page, ["1:1"])
  await makeAndDownload(page, "1:1", "webcodecs")
  await axe(page)
})
