"use client"

import { FFmpeg } from "@ffmpeg/ffmpeg"
import { toBlobURL } from "@ffmpeg/util"
import { drawFrame, type Ctx } from "@/engine/draw"
import { layoutFor } from "@/engine/layout"
import { FPS } from "@/engine/timeline"
import { Cancelled, type Job, type Rendered } from "./job"

/**
 * The fallback for browsers without a WebCodecs H.264 encoder: FFmpeg compiled to WebAssembly (single-thread core,
 * libx264), fetched from jsDelivr only when it's needed. It's much slower and the core is a 35 MB download.
 *
 * Frames are drawn on the same canvas as the main path, saved as high-quality JPEGs and encoded five seconds at a
 * time, so the in-memory file system never holds more than one chunk. The chunks are joined without re-encoding.
 */
export const CORE_VERSION = "0.13.0"
const CORE = `https://cdn.jsdelivr.net/npm/@ffmpeg/core@${CORE_VERSION}/dist/esm`
const CHUNK = 150

let instance: Promise<FFmpeg> | null = null

async function load(onProgress?: (p: number) => void): Promise<FFmpeg> {
  if (!instance) {
    instance = (async () => {
      const ff = new FFmpeg()
      const coreURL = await toBlobURL(`${CORE}/ffmpeg-core.js`, "text/javascript")
      const wasmURL = await toBlobURL(`${CORE}/ffmpeg-core.wasm`, "application/wasm", true, (e) => {
        if (e.total > 0) onProgress?.(e.received / e.total)
      })
      await ff.load({ coreURL, wasmURL })
      return ff
    })()
    instance.catch(() => {
      instance = null
    })
  }
  return instance
}

function jpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? b.arrayBuffer().then((a) => resolve(new Uint8Array(a)), reject) : reject(new Error("Couldn't capture a frame."))), "image/jpeg", 0.92),
  )
}

const name = (i: number) => `f${String(i).padStart(5, "0")}.jpg`

export async function renderFfmpeg(job: Job): Promise<Rendered> {
  const started = performance.now()
  const ff = await load((p) => job.onProgress?.(p, "loading"))
  const loadMs = Math.round(performance.now() - started)
  const L = layoutFor(job.aspect)
  const canvas = document.createElement("canvas")
  canvas.width = L.w
  canvas.height = L.h
  const ctx = canvas.getContext("2d", { alpha: false }) as unknown as Ctx | null
  if (!ctx) throw new Error("This browser couldn't create a drawing canvas.")
  const frame = { listing: job.listing, timeline: job.timeline, layout: L, assets: job.assets }
  const total = job.timeline.frames
  const chunks = Math.ceil(total / CHUNK)
  let chunkShare = 0
  const onExec = ({ progress }: { progress: number }) => job.onProgress?.((chunkShare + 0.35 + 0.65 * Math.min(1, Math.max(0, progress))) / chunks, "encoding")
  ff.on("progress", onExec)
  const parts: string[] = []
  try {
    for (let c = 0; c < chunks; c++) {
      chunkShare = c
      const start = c * CHUNK
      const end = Math.min(total, start + CHUNK)
      for (let i = start; i < end; i++) {
        if (job.signal?.aborted) throw new Cancelled()
        drawFrame(ctx, frame, i / FPS)
        await ff.writeFile(name(i), await jpeg(canvas))
        if (i % 10 === 0) job.onProgress?.((c + (0.35 * (i - start + 1)) / (end - start)) / chunks, "drawing")
      }
      const part = `part${c}.mp4`
      // prettier-ignore
      await ff.exec(["-framerate", String(FPS), "-start_number", String(start), "-i", "f%05d.jpg", "-frames:v", String(end - start),
        "-c:v", "libx264", "-preset", "superfast", "-crf", "23", "-g", String(FPS * 2),
        // The JPEG frames are full range; convert to the TV range that phones and social platforms expect.
        "-vf", "scale=out_range=tv,format=yuv420p", "-color_range", "tv", part])
      for (let i = start; i < end; i++) await ff.deleteFile(name(i))
      parts.push(part)
    }
    await ff.writeFile("parts.txt", parts.map((p) => `file '${p}'`).join("\n"))
    await ff.exec(["-f", "concat", "-safe", "0", "-i", "parts.txt", "-c", "copy", "-movflags", "+faststart", "out.mp4"])
    const data = (await ff.readFile("out.mp4")) as Uint8Array
    const bytes = new Uint8Array(data.byteLength)
    bytes.set(data)
    return {
      blob: new Blob([bytes], { type: "video/mp4" }),
      engine: "ffmpeg",
      codec: "h264 (libx264, ffmpeg.wasm)",
      width: L.w,
      height: L.h,
      frames: total,
      seconds: job.timeline.total,
      ms: Math.round(performance.now() - started),
      loadMs,
      bytes: bytes.byteLength,
    }
  } finally {
    ff.off("progress", onExec)
    // Leave the file system empty for the next render, whatever happened.
    for (const n of (await ff.listDir("/").catch(() => [])).filter((x) => !x.isDir).map((x) => x.name)) await ff.deleteFile(n).catch(() => {})
  }
}
