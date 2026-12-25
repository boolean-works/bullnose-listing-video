import type { Scene, Script } from "./types"

export const FPS = 30
/** Cross-fade between scenes, taken from the end of the outgoing one so the total doesn't change. */
export const FADE = 0.5

export type Item = { kind: "scene"; index: number; scene: Scene; start: number; end: number } | { kind: "end"; index: number; start: number; end: number }

export interface Timeline {
  items: Item[]
  total: number
  frames: number
}

export function timeline(s: Pick<Script, "scenes" | "endSeconds">): Timeline {
  const items: Item[] = []
  let t = 0
  s.scenes.forEach((scene, index) => {
    items.push({ kind: "scene", index, scene, start: t, end: t + scene.seconds })
    t += scene.seconds
  })
  items.push({ kind: "end", index: s.scenes.length, start: t, end: t + s.endSeconds })
  t += s.endSeconds
  const total = Math.round(t * 1000) / 1000
  return { items, total, frames: Math.round(total * FPS) }
}

export interface Moment {
  item: Item
  /** Seconds since this item started. */
  local: number
  /** 0..1 through this item. */
  progress: number
  /** The next item fading in over the last FADE seconds, with its opacity. */
  incoming?: { item: Item; alpha: number }
}

/** What is on screen at time t (seconds). */
export function at(tl: Timeline, t: number): Moment {
  const time = Math.min(Math.max(t, 0), tl.total - 1e-6)
  const i = Math.max(0, tl.items.findIndex((x) => time >= x.start && time < x.end))
  const item = tl.items[i]
  const local = time - item.start
  const length = item.end - item.start
  const m: Moment = { item, local, progress: length > 0 ? local / length : 1 }
  const next = tl.items[i + 1]
  const fadeStart = item.end - Math.min(FADE, length / 2)
  if (next && time >= fadeStart) m.incoming = { item: next, alpha: (time - fadeStart) / (item.end - fadeStart) }
  return m
}

export function frameTime(frame: number): number {
  return frame / FPS
}

/** Microseconds, as encoders want them. */
export function frameTimestampUs(frame: number): number {
  return Math.round((frame * 1_000_000) / FPS)
}
