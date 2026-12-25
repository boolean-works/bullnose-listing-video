import type { Assets } from "@/engine/draw"
import type { Timeline } from "@/engine/timeline"
import type { Aspect, Listing } from "@/engine/types"

export type Engine = "webcodecs" | "ffmpeg"

export interface Job {
  listing: Listing
  timeline: Timeline
  aspect: Aspect
  assets: Assets
  signal?: AbortSignal
  /** Called after each frame is handed to the encoder (and, for ffmpeg, while it encodes). 0..1. */
  onProgress?: (done: number, stage: "drawing" | "encoding" | "loading") => void
}

export interface Rendered {
  blob: Blob
  engine: Engine
  /** What the encoder reports it used, e.g. "avc1.640028". */
  codec: string
  width: number
  height: number
  frames: number
  seconds: number
  /** Wall-clock time for the whole render, measured in this browser. */
  ms: number
  /** Time spent downloading the encoder (ffmpeg.wasm only), included in ms. */
  loadMs?: number
  bytes: number
}

/** Bits per second per format: enough for sharp text over slow pans, small enough to upload from a phone. */
export const BITRATE: Record<Aspect, number> = { "9:16": 6_000_000, "1:1": 4_500_000, "16:9": 6_000_000 }

export class Cancelled extends Error {
  constructor() {
    super("Rendering was cancelled.")
  }
}
