import engines from "./engines-run.json"
import sample from "./sample-run.json"

/** Results of scripts/sample-run.mts and scripts/engines.mts. Every timing on the site comes from these files. */
export interface Probe {
  codec: string
  profile: string
  width: number
  height: number
  fps: string
  frames: number
  pixFmt: string
  duration: number
  bytes: number
}
export interface RenderRun {
  aspect: "9:16" | "1:1" | "16:9"
  engine: "webcodecs" | "ffmpeg"
  codec: string
  ms: number
  loadMs: number
  bytes: number
  probe: Probe
}
export interface SampleRun {
  measured: string
  how: string
  machine: string
  browser: string
  script: { scenes: number; summary: string; checks: string }
  renders: RenderRun[]
  sampleVideoBytes: number
}
export interface EngineRun {
  browser: string
  version?: string
  avc?: string
  detected?: string
  engine?: string
  codec?: string
  ms?: number
  bytes?: number
  probe?: { codec_name: string; profile: string; width: number; height: number; pix_fmt: string; nb_read_frames: string; duration: number }
  error?: string
}

export const SAMPLE_RUN = sample as SampleRun
export const ENGINE_RUN = engines as { measured: string; machine: string; runs: EngineRun[] }

export const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`
export const mb = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`
export const ENGINE_NAME = { webcodecs: "WebCodecs (browser's H.264 encoder) + Mediabunny", ffmpeg: "ffmpeg.wasm fallback (libx264)" } as const
export const FORMAT_NAME = { "9:16": "Vertical 9:16 (1080 × 1920)", "1:1": "Square 1:1 (1080 × 1080)", "16:9": "Wide 16:9 (1920 × 1080)" } as const

export function dateLabel(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
}
