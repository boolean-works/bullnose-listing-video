/**
 * Screenshots, video frames and cover images, from a running site (take the final set from the live site).
 *   BASE_URL=https://bullnose-listing-video.vercel.app pnpm shots
 *   pnpm shots compose     (re-compose covers from existing screenshots)
 * The video frames come from MP4s the studio makes during this run, not from mock-ups.
 */
import { chromium, type Browser, type BrowserContextOptions, type Page } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { copyFile, mkdir, mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3997"
const ROOT = process.cwd()
const OUT = path.join(ROOT, "screenshots")
const UPWORK = path.join(ROOT, "upwork")
const RUN = JSON.parse(readFileSync(path.join(ROOT, "src", "content", "sample-run.json"), "utf8")) as { renders: { aspect: string; engine: string; ms: number }[]; machine: string }
const VERTICAL_S = (RUN.renders.find((r) => r.aspect === "9:16" && r.engine === "webcodecs")!.ms / 1000).toFixed(1)
const field = (page: Page, label: string, tag: "input" | "textarea" = "input") => page.locator(`wa-${tag}`).getByLabel(label, { exact: true })

async function go(page: Page, url: string) {
  await page.goto(BASE + url, { waitUntil: "domcontentloaded" })
  await page.waitForLoadState("networkidle").catch(() => {})
  await page.evaluate(() => Promise.all([document.fonts.ready, ...(location.pathname.startsWith("/studio") ? ["wa-tab-group", "wa-button", "wa-textarea"].map((t) => customElements.whenDefined(t)) : [])]))
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" })
  await page.waitForTimeout(800)
}
const shot = async (page: Page, name: string) => {
  await page.mouse.move(0, 0)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(OUT, `${name}.png`) })
  console.log("  ✓", name)
}
async function scrollTo(page: Page, selector: string, offset = 80) {
  await page.locator(selector).first().evaluate((el, o) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o), offset)
  await page.waitForTimeout(400)
}
async function approve(page: Page) {
  await page.getByRole("tab", { name: /Script/ }).click()
  await field(page, "Approved by").fill("Imogen Varley")
  await page.getByRole("button", { name: "Approve the script" }).click()
  await page.getByText("Approved by Imogen Varley").waitFor()
}
async function formats(page: Page, want: string[]) {
  for (const [a, label] of [["9:16", /Vertical 9:16/], ["1:1", /Square 1:1/], ["16:9", /Wide 16:9/]] as const) {
    const box = page.locator("wa-checkbox").filter({ hasText: label })
    if ((await box.evaluate((e) => (e as HTMLInputElement).checked)) !== want.includes(a)) await box.click()
  }
}
/** Pauses the preview at a moment where the caption is fully shown. */
async function previewAt(page: Page, seconds: number) {
  await page.getByRole("slider", { name: "Position in the video" }).evaluate((el, s) => {
    const input = el as HTMLInputElement
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    set.call(input, String(s))
    input.dispatchEvent(new Event("input", { bubbles: true }))
    input.dispatchEvent(new Event("change", { bubbles: true }))
  }, seconds)
  await page.waitForTimeout(500)
}

async function desktop(browser: Browser, dl: string) {
  console.log("desktop")
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce", acceptDownloads: true })
  const page = await ctx.newPage()
  await go(page, "/")
  await shot(page, "desktop-home")
  await go(page, "/studio")
  await previewAt(page, 2.5)
  await shot(page, "desktop-listing")
  await page.getByRole("tab", { name: /Script/ }).click()
  await previewAt(page, 10.5)
  await scrollTo(page, "wa-tab-group", 16)
  await shot(page, "desktop-script")
  const cap = field(page, "Caption for scene 2", "textarea")
  const original = await cap.inputValue()
  await cap.fill("Best street in City Beach, 5 bedrooms and guaranteed capital growth")
  await page.getByText(/problems? to fix before it can be approved/).waitFor()
  await scrollTo(page, 'li[data-scene="1"]', 24)
  await shot(page, "desktop-flagged")
  await cap.fill(original)
  await page.getByText("Every caption passes the checks.").waitFor()
  await page.getByRole("tab", { name: /Look/ }).click()
  await previewAt(page, 38)
  await scrollTo(page, "wa-tab-group", 16)
  await shot(page, "desktop-look")
  await approve(page)
  await page.getByRole("tab", { name: /Video/ }).click()
  await formats(page, ["9:16", "1:1", "16:9"])
  await page.getByRole("button", { name: /Make the video/ }).click()
  for (const a of ["9:16", "1:1", "16:9"]) {
    const card = page.locator(`li[data-render="${a}"][data-status="done"]`)
    await card.waitFor({ timeout: 180_000 })
    const [d] = await Promise.all([page.waitForEvent("download"), card.getByRole("link", { name: /Download the MP4/ }).click()])
    await d.saveAs(path.join(dl, `${a.replace(":", "x")}.mp4`))
  }
  await previewAt(page, 30.5)
  await scrollTo(page, 'li[data-render="9:16"]', 120)
  await shot(page, "desktop-done")
  await go(page, "/how-it-works")
  await scrollTo(page, "#measured")
  await shot(page, "desktop-measured")
  await scrollTo(page, "#browsers")
  await shot(page, "desktop-browsers")
  await scrollTo(page, "#checks")
  await shot(page, "desktop-checks")
  await ctx.close()
}

const phoneCtx: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  reducedMotion: "reduce",
  acceptDownloads: true,
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
}

async function mobile(browser: Browser) {
  console.log("mobile")
  const ctx = await browser.newContext(phoneCtx)
  const page = await ctx.newPage()
  await go(page, "/")
  await shot(page, "mobile-home")
  await go(page, "/studio")
  await previewAt(page, 2.5)
  await scrollTo(page, "h1", 12)
  await shot(page, "mobile-studio")
  await page.getByRole("tab", { name: /Script/ }).click()
  await scrollTo(page, 'li[data-scene="0"]', 12)
  await shot(page, "mobile-script")
  await approve(page)
  await page.getByRole("tab", { name: /Video/ }).click()
  await formats(page, ["9:16"])
  await page.getByRole("button", { name: /Make the video/ }).click()
  await page.locator('li[data-render="9:16"][data-status="done"]').waitFor({ timeout: 180_000 })
  await scrollTo(page, 'li[data-render="9:16"]', 12)
  await shot(page, "mobile-done")
  await ctx.close()
}

/** Real frames from the MP4s the studio just made. */
function frames(dl: string) {
  console.log("frames")
  const grab = (file: string, t: number, scale: string, name: string) => {
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(t), "-i", path.join(dl, file), "-frames:v", "1", "-vf", `scale=${scale}`, path.join(OUT, `${name}.png`)])
    console.log("  ✓", name)
  }
  grab("9x16.mp4", 2.5, "540:960", "frame-hook")
  grab("9x16.mp4", 7, "540:960", "frame-feature")
  grab("9x16.mp4", 30.5, "540:960", "frame-price")
  grab("9x16.mp4", 38, "540:960", "frame-end")
  grab("1x1.mp4", 2.5, "720:720", "frame-square")
  grab("16x9.mp4", 14, "960:540", "frame-wide")
}

async function compose(browser: Browser) {
  console.log("compose")
  const html = pathToFileURL(path.join(ROOT, "scripts", "cover.html")).href
  const HOST = "bullnose-listing-video.vercel.app"
  const frame = (shot: string, code: string, title: string, sub: string, out: string, url: string) => ({ mode: "frame", out: path.join(UPWORK, out), w: 1600, h: 1200, q: { shot, code, title, sub, url: `${HOST}${url}` } })
  const jobs: { mode: string; out: string; w: number; h: number; q?: Record<string, string> }[] = [
    { mode: "cover", out: path.join(OUT, "cover.png"), w: 1600, h: 1200 },
    { mode: "og", out: path.join(ROOT, "public", "og.png"), w: 1200, h: 630 },
    {
      mode: "formats",
      out: path.join(UPWORK, "02-formats.png"),
      w: 1600,
      h: 1200,
      q: { code: "02", title: "One listing in, three ready-to-post videos out", sub: "A 40 second vertical video for Reels, TikTok and Shorts, plus square and widescreen versions, each with burned-in captions, the agency's colours and an end card with the price, inspection time and agent." },
    },
    frame("desktop-script", "03", "A script from the listing's own facts, with a live preview", "The template (or Claude, when a key is set) writes a hook, the features over their room photos, the specs, the exact price and the inspection time, fitted to 30 to 45 seconds. Edit any caption, photo or timing.", "03-script.png", "/studio"),
    frame("desktop-flagged", "04", "Invented figures, guarantees and superlatives are caught before approval", "Every number must come from the listing, the price must match the advertised wording, and investment promises are blocked, following the Australian Consumer Law. A named person approves before any video is made.", "04-checks.png", "/studio"),
    frame("desktop-done", "05", "Rendered in the browser and downloaded straight away", `WebCodecs encodes H.264 on the device and Mediabunny writes a fast-start MP4: ${VERTICAL_S} s for the 40 second vertical video on a MacBook Air M4. Browsers without it get an ffmpeg.wasm fallback.`, "05-render.png", "/studio"),
    {
      mode: "phones",
      out: path.join(UPWORK, "06-mobile.png"),
      w: 1600,
      h: 1200,
      q: { shots: "mobile-studio,mobile-script,mobile-done", code: "06", title: "Works on a phone, with honest limits", sub: "Choose the listing, check the captions and make the video at 390px. Phones without an H.264 encoder fall back to ffmpeg.wasm, and the site says it hasn't been tested on a real phone yet." },
    },
    frame("desktop-browsers", "07", "Measured, with what works in which browser written down", "Render times for every format, checked with ffprobe; Chrome, Chrome for Testing and WebKit measured, Safari and Firefox documented. A WebKit bug that blanked captions was found and fixed on the way.", "07-measured.png", "/how-it-works"),
  ]
  for (const job of jobs) {
    const ctx = await browser.newContext({ viewport: { width: job.w, height: job.h }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.goto(`${html}?${new URLSearchParams({ mode: job.mode, ...(job.q ?? {}) })}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every((i) => i.complete))
    await page.waitForTimeout(500)
    await page.screenshot({ path: job.out })
    await ctx.close()
    console.log("  ✓", path.relative(ROOT, job.out))
  }
  await copyFile(path.join(OUT, "cover.png"), path.join(UPWORK, "01-cover.png"))
}

const only = process.argv[2]
await mkdir(OUT, { recursive: true })
await mkdir(UPWORK, { recursive: true })
const browser = await chromium.launch({ channel: "chrome" })
if (!only || only === "screens") {
  const dl = await mkdtemp(path.join(tmpdir(), "bullnose-shots-"))
  await desktop(browser, dl)
  await mobile(browser)
  frames(dl)
}
if (!only || only === "compose") await compose(browser)
await browser.close()
