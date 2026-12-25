import { expect, type Download, type Page } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

/** Opens a page and, on the studio, waits until Web Awesome has defined the elements the tests use. */
export async function ready(page: Page, path: string) {
  await page.goto(path)
  if (path.startsWith("/studio")) {
    await page.evaluate(() => Promise.all(["wa-tab-group", "wa-button", "wa-input", "wa-textarea", "wa-checkbox", "wa-radio"].map((t) => customElements.whenDefined(t))))
    await page.waitForTimeout(300)
  }
}

/** A Web Awesome input or textarea by its visible label (React sets `label` as a property, so there may be no attribute). */
export const field = (page: Page, label: string, tag: "input" | "textarea" = "input") => page.locator(`wa-${tag}`).getByLabel(label, { exact: true })

export async function tab(page: Page, name: RegExp) {
  await page.getByRole("tab", { name }).click()
}

export async function approve(page: Page, name = "Test reviewer") {
  await tab(page, /Script/)
  await field(page, "Approved by").fill(name)
  await page.getByRole("button", { name: "Approve the script" }).click()
  await expect(page.getByText(`Approved by ${name}`)).toBeVisible()
}

/** Ticks exactly these formats on the Video step. */
export async function formats(page: Page, want: ("9:16" | "1:1" | "16:9")[]) {
  for (const [a, label] of [["9:16", /Vertical 9:16/], ["1:1", /Square 1:1/], ["16:9", /Wide 16:9/]] as const) {
    const box = page.locator("wa-checkbox").filter({ hasText: label })
    if ((await box.evaluate((e) => (e as HTMLInputElement).checked)) !== want.includes(a)) await box.click()
  }
}

export async function makeAndDownload(page: Page, aspect: "9:16" | "1:1" | "16:9", engine: "webcodecs" | "ffmpeg", timeout = 120_000): Promise<string> {
  await page.getByRole("button", { name: /Make the video/ }).click()
  const card = page.locator(`li[data-render="${aspect}"][data-status="done"][data-engine="${engine}"]`)
  const failed = page.locator(`li[data-render="${aspect}"][data-status="failed"]`)
  await expect(card.or(failed)).toBeVisible({ timeout })
  if (await failed.isVisible()) throw new Error(`The ${aspect} render failed: ${(await failed.innerText()).replace(/\s+/g, " ")}`)
  const [dl] = await Promise.all([page.waitForEvent("download"), card.getByRole("link", { name: /Download the MP4/ }).click()])
  return save(dl)
}

async function save(dl: Download): Promise<string> {
  const file = join(mkdtempSync(join(tmpdir(), "bullnose-")), dl.suggestedFilename())
  await dl.saveAs(file)
  return file
}

export interface Probe {
  codec: string
  profile: string
  width: number
  height: number
  frames: number
  pixFmt: string
  duration: number
}

/** ffprobe, counting frames by decoding them all. */
export function probe(file: string): Probe {
  const out = JSON.parse(
    execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,profile,width,height,nb_read_frames,pix_fmt:format=duration", "-of", "json", file]).toString(),
  )
  const s = out.streams[0]
  return { codec: s.codec_name, profile: s.profile, width: s.width, height: s.height, frames: Number(s.nb_read_frames), pixFmt: s.pix_fmt, duration: Number(out.format.duration) }
}
