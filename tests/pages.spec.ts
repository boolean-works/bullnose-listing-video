import { expect, test } from "@playwright/test"
import { ready } from "./helpers"

const PAGES = [
  { path: "/", h1: "Every listing gets a vertical video, ready to post." },
  { path: "/studio", h1: "Make a listing video" },
  { path: "/how-it-works", h1: "From listing to MP4, inside the browser" },
]

for (const p of PAGES) {
  test(`${p.path} loads with the required footer and no sideways scroll`, async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (e) => errors.push(e.message))
    await ready(page, p.path)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.h1)
    await expect(page.getByText("Bullnose is a Boolean Works product")).toBeVisible()
    await expect(page.getByText(/Business details shown are sample content\./)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
    expect(errors).toEqual([])
  })
}

test("unknown pages get a 404 page", async ({ page }) => {
  const res = await page.goto("/no-such-page")
  expect(res?.status()).toBe(404)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That page isn't here")
})

test("home: the sample video and measured results are real files and numbers", async ({ page, request }) => {
  await ready(page, "/")
  const video = page.locator("video")
  await expect(video).toHaveAttribute("poster", "/sample/poster-9x16.jpg")
  await expect(video).toHaveAttribute("preload", "none")
  const mp4 = await request.head("/sample/sample-9x16.mp4")
  expect(mp4.status()).toBe(200)
  expect(mp4.headers()["content-type"]).toContain("video/mp4")
  expect((await request.head("/sample/poster-9x16.jpg")).status()).toBe(200)
  const rows = page.getByRole("region", { name: "Measured render times" }).locator("tbody tr")
  await expect(rows).toHaveCount(4)
  await expect(rows.first()).toContainText("1194 frames")
})

test("how it works: every photo is credited with its Pexels page", async ({ page }) => {
  await ready(page, "/how-it-works")
  const rows = page.getByRole("region", { name: "Photo credits" }).locator("tbody tr")
  await expect(rows).toHaveCount(9)
  for (const row of await rows.all()) {
    await expect(row.getByRole("link").first()).toHaveAttribute("href", /^https:\/\/www\.pexels\.com\/@/)
    await expect(row.getByRole("link").nth(1)).toHaveAttribute("href", /^https:\/\/www\.pexels\.com\/photo\/.+-\d+\/$/)
  }
  await expect(page.locator("#sources li")).toHaveCount(20)
  await expect(page.getByText("This path is unverified", { exact: false })).toBeVisible()
})

test("robots, sitemap and icon", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text()
  expect(robots).toContain("Disallow: /api/")
  const sitemap = await (await request.get("/sitemap.xml")).text()
  for (const p of ["/studio", "/how-it-works"]) expect(sitemap).toContain(`bullnose-listing-video.vercel.app${p}`)
  expect((await request.get("/icon.svg")).status()).toBe(200)
})

test("buttons and nav links are at least 44 by 44 px", async ({ page }) => {
  for (const path of ["/", "/how-it-works", "/studio"]) {
    await ready(page, path)
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("header a, nav a, a.btn, button, wa-button, wa-tab, wa-radio, label.btn")]
        .filter((e) => (e as HTMLElement).offsetParent !== null)
        .map((e) => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
        .map(({ e, r }) => `${e.tagName} "${(e.textContent ?? "").trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`),
    )
    expect(small, path).toEqual([])
  }
})
