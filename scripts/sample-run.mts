/**
 * The measured run behind every number on the site.
 *
 *   pnpm build && pnpm exec next start -p 3997 &   # or BASE_URL=https://bullnose-listing-video.vercel.app
 *   pnpm sample-run
 *
 * Drives the real studio in Google Chrome (headless): template script for the sample listing, approval, then all
 * three formats with WebCodecs and the vertical one again with the ffmpeg.wasm fallback. Every MP4 is checked with
 * ffprobe. Writes src/content/sample-run.json and the sample video and poster in public/sample/.
 */
import { chromium, type Page } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { mkdirSync, statSync, writeFileSync } from "node:fs"
import { cpus } from "node:os"
import { join } from "node:path"

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3997"
const ROOT = process.cwd()
const TMP = join(ROOT, "test-results", "sample-run")
mkdirSync(TMP, { recursive: true })
mkdirSync(join(ROOT, "public", "sample"), { recursive: true })

function probe(file: string) {
  const out = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,profile,width,height,r_frame_rate,nb_read_frames,pix_fmt:format=duration,size", "-of", "json", file]).toString()
  const j = JSON.parse(out)
  const s = j.streams[0]
  return { codec: s.codec_name, profile: s.profile, width: s.width, height: s.height, fps: s.r_frame_rate, frames: Number(s.nb_read_frames), pixFmt: s.pix_fmt, duration: Number(j.format.duration), bytes: Number(j.format.size) }
}

async function make(page: Page, aspects: string[], ffmpeg: boolean) {
  await page.getByRole("tab", { name: /Video/ }).click()
  for (const [a, label] of [["9:16", /Vertical/], ["1:1", /Square/], ["16:9", /Wide/]] as const) {
    const box = page.locator("wa-checkbox").filter({ hasText: label })
    const want = aspects.includes(a)
    if ((await box.evaluate((e) => (e as HTMLInputElement).checked)) !== want) await box.click()
  }
  const force = page.locator("wa-checkbox").filter({ hasText: /ffmpeg.wasm fallback/ })
  if ((await force.evaluate((e) => (e as HTMLInputElement).checked)) !== ffmpeg) await force.click()
  await page.getByRole("button", { name: /Make the video/ }).click()
  const out = []
  for (const a of aspects) {
    // Match the engine too, so a finished card left over from the previous run isn't picked up.
    const card = page.locator(`li[data-render="${a}"][data-status="done"][data-engine="${ffmpeg ? "ffmpeg" : "webcodecs"}"]`)
    await card.waitFor({ timeout: 600_000 })
    const d = await card.evaluate((e) => ({ ...(e as HTMLElement).dataset }))
    const [dl] = await Promise.all([page.waitForEvent("download"), card.getByRole("link", { name: /Download the MP4/ }).click()])
    const file = join(TMP, `${a.replace(":", "x")}-${d.engine}.mp4`)
    await dl.saveAs(file)
    out.push({ aspect: a, engine: d.engine, codec: d.codec, ms: Number(d.ms), loadMs: Number(d.loadMs), bytes: Number(d.bytes), file, probe: probe(file) })
  }
  return out
}

const browser = await chromium.launch({ channel: "chrome" })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
await page.goto(`${BASE}/studio`)
await page.getByRole("tab", { name: /Script/ }).click()
const scenes = await page.locator("li[data-scene]").count()
const summary = await page.locator("text=/scenes, .* s with the/").first().innerText()
const flagsText = await page.locator("text=/Every caption passes the checks|problem.* to fix/").first().innerText()
await page.locator("wa-input[label='Approved by'] input").fill("Sample run")
await page.getByRole("button", { name: "Approve the script" }).click()

const webcodecs = await make(page, ["9:16", "1:1", "16:9"], false)
const ffmpeg = await make(page, ["9:16"], true)
const version = browser.version()
await browser.close()

const vertical = webcodecs.find((r) => r.aspect === "9:16")!
execFileSync("cp", [vertical.file, join(ROOT, "public", "sample", "sample-9x16.mp4")])
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-ss", "1.6", "-i", vertical.file, "-frames:v", "1", "-vf", "scale=540:-1", "-q:v", "4", join(ROOT, "public", "sample", "poster-9x16.jpg")])

const strip = ({ file, ...r }: { file: string } & Record<string, unknown>) => (void file, r)
const result = {
  measured: new Date().toISOString().slice(0, 10),
  how: "scripts/sample-run.mts drives the studio in headless Google Chrome: the sample listing's template script, approval, then each format. Every file is checked with ffprobe (frames counted by decoding).",
  machine: `MacBook Air, Apple M4 (${cpus().length} cores), macOS`,
  browser: `Google Chrome ${version}, headless`,
  script: { scenes, summary, checks: flagsText },
  renders: [...webcodecs, ...ffmpeg].map(strip),
  sampleVideoBytes: statSync(join(ROOT, "public", "sample", "sample-9x16.mp4")).size,
}
writeFileSync(join(ROOT, "src", "content", "sample-run.json"), JSON.stringify(result, null, 2) + "\n")
console.log(JSON.stringify(result, null, 2))
