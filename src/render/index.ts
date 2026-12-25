"use client"

import type { Aspect } from "@/engine/types"
import type { Engine, Job, Rendered } from "./job"
import { canUseWebCodecs, renderWebCodecs } from "./webcodecs"

export type { Engine, Job, Rendered } from "./job"
export { Cancelled } from "./job"

/** Which engine a render will use here: WebCodecs when the browser can encode H.264 at that size, else ffmpeg.wasm. */
export async function engineFor(aspect: Aspect): Promise<Engine> {
  return (await canUseWebCodecs(aspect)) ? "webcodecs" : "ffmpeg"
}

export async function render(job: Job, choice: Engine | "auto" = "auto"): Promise<Rendered> {
  const engine = choice === "auto" ? await engineFor(job.aspect) : choice
  if (engine === "webcodecs") return renderWebCodecs(job)
  // Loaded only when needed: the fallback pulls in ffmpeg.wasm's worker and a 35 MB core.
  const { renderFfmpeg } = await import("./ffmpeg")
  return renderFfmpeg(job)
}
