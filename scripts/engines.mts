/**
 * Records which encoder each Playwright browser gets and whether the studio's MP4 comes out valid.
 * These are Playwright's own builds (Chrome for Testing, patched WebKit and Firefox), not the shipped browsers.
 *
 *   pnpm exec next start -p 3997 &  &&  tsx scripts/engines.mts
 * Writes src/content/engines-run.json.
 */
import { chromium, firefox, webkit, type BrowserType } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3997"
const TMP = join(process.cwd(), "test-results", "engines")
mkdirSync(TMP, { recursive: true })
const out = []

for (const [label, type] of [["Chrome for Testing (Playwright Chromium)", chromium], ["Playwright WebKit", webkit], ["Playwright Firefox", firefox]] as [string, BrowserType][]) {
  let browser
  try {
    browser = await type.launch()
  } catch (e) {
    const lines = (e as Error).message.split("\n")
    const why = lines.find((l) => l.includes("[err]") && !l.includes("headless mode"))?.replace(/^.*\[err\]\s*/, "").trim() ?? lines[0]
    const row = { browser: label, error: `Didn't start on this Mac (“${why}”), so it wasn't measured.` }
    console.log(JSON.stringify(row))
    out.push(row)
    continue
  }
  const version = browser.version()
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
  const row: Record<string, unknown> = { browser: label, version }
  try {
    await page.goto(`${BASE}/studio`)
    row.avc = await page.evaluate(`(async () => {
      if (typeof VideoEncoder === "undefined") return "no VideoEncoder"
      try { const r = await VideoEncoder.isConfigSupported({ codec: "avc1.640028", width: 1080, height: 1920, bitrate: 6e6, framerate: 30 }); if (r.supported) return "High 4.0 supported" } catch (e) { return "error: " + e.message }
      try { const r = await VideoEncoder.isConfigSupported({ codec: "avc1.424028", width: 1080, height: 1920, bitrate: 6e6, framerate: 30 }); return r.supported ? "Constrained Baseline 4.0 supported" : "not supported" } catch (e) { return "error: " + e.message }
    })()`)
    await page.getByRole("tab", { name: /Script/ }).click()
    await page.locator("wa-input[label='Approved by'] input").fill("Engine run")
    await page.getByRole("button", { name: "Approve the script" }).click()
    await page.getByRole("tab", { name: /Video/ }).click()
    const enc = page.locator('[data-encoder]:not([data-encoder="checking"])')
    await enc.waitFor({ timeout: 30_000 })
    row.detected = await enc.getAttribute("data-encoder")
    const started = Date.now()
    await page.getByRole("button", { name: /Make the video/ }).click()
    const card = page.locator(`li[data-render="9:16"][data-status="done"], li[data-render="9:16"][data-status="failed"]`)
    await card.waitFor({ timeout: 240_000 })
    if ((await card.getAttribute("data-status")) === "failed") throw new Error(await card.innerText())
    const d = await card.evaluate((e) => ({ ...(e as HTMLElement).dataset }))
    const [dl] = await Promise.all([page.waitForEvent("download"), card.getByRole("link", { name: /Download the MP4/ }).click()])
    const file = join(TMP, `${label.split(" ")[0].toLowerCase()}-${type.name()}.mp4`)
    await dl.saveAs(file)
    const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,profile,width,height,nb_read_frames,pix_fmt:format=duration", "-of", "json", file]).toString())
    Object.assign(row, { engine: d.engine, codec: d.codec, ms: Number(d.ms), loadMs: Number(d.loadMs), bytes: Number(d.bytes), wallMs: Date.now() - started, probe: { ...probe.streams[0], duration: Number(probe.format.duration) } })
  } catch (e) {
    row.error = (e as Error).message.split("\n")[0].slice(0, 300)
  }
  console.log(JSON.stringify(row))
  out.push(row)
  await browser.close()
}
writeFileSync(join(process.cwd(), "src", "content", "engines-run.json"), JSON.stringify({ measured: new Date().toISOString().slice(0, 10), machine: "MacBook Air, Apple M4, macOS", runs: out }, null, 2) + "\n")
