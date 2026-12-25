"use client"

import { BufferTarget, CanvasSource, canEncodeVideo, Mp4OutputFormat, Output, Quality } from "mediabunny"
import { drawFrame, type Ctx } from "@/engine/draw"
import { layoutFor, SIZES } from "@/engine/layout"
import { FPS } from "@/engine/timeline"
import type { Aspect } from "@/engine/types"
import { BITRATE, Cancelled, type Job, type Rendered } from "./job"

/** True when this browser can encode H.264 at this size with WebCodecs. */
export async function canUseWebCodecs(aspect: Aspect): Promise<boolean> {
  if (typeof window === "undefined" || typeof VideoEncoder === "undefined") return false
  const { w, h } = SIZES[aspect]
  try {
    return await canEncodeVideo("avc", { width: w, height: h, frameRate: FPS, quality: new Quality({ bitrate: BITRATE[aspect] }) })
  } catch {
    return false
  }
}

/**
 * Draws every frame on a canvas and hands it to the browser's own H.264 encoder (WebCodecs, usually hardware),
 * muxed into an MP4 with Mediabunny. The moov box goes first ("fast start") so the file plays while it downloads.
 */
export async function renderWebCodecs(job: Job): Promise<Rendered> {
  const started = performance.now()
  const L = layoutFor(job.aspect)
  const canvas = document.createElement("canvas")
  canvas.width = L.w
  canvas.height = L.h
  const ctx = canvas.getContext("2d", { alpha: false }) as unknown as Ctx | null
  if (!ctx) throw new Error("This browser couldn't create a drawing canvas.")

  let codec = "avc"
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() })
  const source = new CanvasSource(canvas, {
    codec: "avc",
    quality: new Quality({ bitrate: BITRATE[job.aspect], bitrateMode: "variable" }),
    keyFrameInterval: 2,
    onEncoderConfig: (c) => {
      codec = c.codec
    },
  })
  output.addVideoTrack(source, { frameRate: FPS })
  await output.start()

  const frame = { listing: job.listing, timeline: job.timeline, layout: L, assets: job.assets }
  const total = job.timeline.frames
  try {
    for (let i = 0; i < total; i++) {
      if (job.signal?.aborted) throw new Cancelled()
      drawFrame(ctx, frame, i / FPS)
      await source.add(i / FPS, 1 / FPS)
      if (i % 5 === 0 || i === total - 1) job.onProgress?.((i + 1) / total, "drawing")
    }
    await output.finalize()
  } catch (e) {
    if (output.state !== "finalized") await output.cancel().catch(() => {})
    throw e
  }
  const buffer = output.target.buffer
  if (!buffer) throw new Error("The encoder finished without a file.")
  return {
    blob: new Blob([buffer], { type: "video/mp4" }),
    engine: "webcodecs",
    codec,
    width: L.w,
    height: L.h,
    frames: total,
    seconds: job.timeline.total,
    ms: Math.round(performance.now() - started),
    bytes: buffer.byteLength,
  }
}
