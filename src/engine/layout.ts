import type { Aspect } from "./types"

export interface Size {
  w: number
  h: number
}

export const SIZES: Record<Aspect, Size> = {
  "9:16": { w: 1080, h: 1920 },
  "1:1": { w: 1080, h: 1080 },
  "16:9": { w: 1920, h: 1080 },
}

export const ASPECTS: Aspect[] = ["9:16", "1:1", "16:9"]

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface Layout extends Size {
  aspect: Aspect
  /** Where text may go. Outside it, platform buttons, the caption bar and the profile line cover the video. */
  safe: Box
  caption: { size: number; lineHeight: number; maxLines: number; padX: number; padY: number; radius: number; /** bottom edge of the caption card */ bottom: number }
  brand: { size: number }
  chip: { size: number; gap: number }
  price: { size: number }
  end: { title: number; body: number; small: number }
}

/**
 * Layouts per format. The vertical safe zone keeps text clear of the top bar, the caption and profile area at the
 * bottom and the buttons at the side that Reels, TikTok and Shorts draw over the video. Meta publishes the strictest
 * figures (14% top, 35% bottom, 6% sides), so those are used; see content/sources.ts.
 */
export function layoutFor(aspect: Aspect): Layout {
  const { w, h } = SIZES[aspect]
  if (aspect === "9:16") {
    // Meta's Reels guidance: keep 14% at the top, 35% at the bottom and 6% at each side free of text.
    const x = Math.round(w * 0.06)
    const y = Math.round(h * 0.14)
    const bottom = Math.round(h * 0.65)
    const safe = { x, y, w: w - 2 * x, h: bottom - y }
    return {
      aspect, w, h, safe,
      caption: { size: 62, lineHeight: 78, maxLines: 3, padX: 34, padY: 26, radius: 22, bottom: safe.y + safe.h },
      brand: { size: 34 },
      chip: { size: 38, gap: 14 },
      price: { size: 92 },
      end: { title: 92, body: 52, small: 30 },
    }
  }
  if (aspect === "1:1") {
    const safe = { x: 64, y: 64, w: w - 128, h: h - 128 }
    return {
      aspect, w, h, safe,
      caption: { size: 54, lineHeight: 68, maxLines: 2, padX: 30, padY: 22, radius: 20, bottom: safe.y + safe.h },
      brand: { size: 30 },
      chip: { size: 32, gap: 12 },
      price: { size: 80 },
      end: { title: 66, body: 40, small: 24 },
    }
  }
  const safe = { x: 96, y: 72, w: w - 192, h: h - 144 }
  return {
    aspect, w, h, safe,
    caption: { size: 54, lineHeight: 68, maxLines: 2, padX: 32, padY: 22, radius: 20, bottom: safe.y + safe.h },
    brand: { size: 30 },
    chip: { size: 32, gap: 12 },
    price: { size: 84 },
    end: { title: 72, body: 42, small: 24 },
  }
}

/**
 * Greedy word wrap with a measuring function (canvas measureText in the browser, a fake in tests).
 * A word longer than the line is split. Lines past maxLines are cut and the last one ends in "…".
 */
export function wrap(text: string, maxWidth: number, measure: (s: string) => number, maxLines = Infinity): { lines: string[]; overflow: boolean } {
  const lines: string[] = []
  let line = ""
  const push = (s: string) => lines.push(s)
  for (const raw of text.trim().split(/\s+/).filter(Boolean)) {
    let word = raw
    while (measure(word) > maxWidth && word.length > 1) {
      // Split an over-long word at the widest prefix that fits.
      let cut = word.length - 1
      while (cut > 1 && measure(word.slice(0, cut)) > maxWidth) cut--
      if (line) {
        push(line)
        line = ""
      }
      push(word.slice(0, cut))
      word = word.slice(cut)
    }
    const next = line ? `${line} ${word}` : word
    if (measure(next) <= maxWidth) line = next
    else {
      if (line) push(line)
      line = word
    }
  }
  if (line) push(line)
  if (lines.length <= maxLines) return { lines, overflow: false }
  const kept = lines.slice(0, maxLines)
  let last = kept[maxLines - 1]
  while (last.length > 1 && measure(`${last}…`) > maxWidth) last = last.slice(0, -1).trimEnd()
  kept[maxLines - 1] = `${last}…`
  return { lines: kept, overflow: true }
}

export interface Crop {
  sx: number
  sy: number
  sw: number
  sh: number
}

/**
 * The part of a photo to draw so it fills the frame (cover), zoomed in by `zoom` (1 = no zoom)
 * and drifting from the centre towards the focus point as `pan` goes 0 → 1. Always stays inside the photo.
 */
export function coverCrop(img: Size, frame: Size, zoom: number, focus: { x: number; y: number }, pan: number): Crop {
  const frameRatio = frame.w / frame.h
  let sw = img.w
  let sh = img.w / frameRatio
  if (sh > img.h) {
    sh = img.h
    sw = img.h * frameRatio
  }
  sw /= zoom
  sh /= zoom
  const cx = img.w / 2 + (focus.x * img.w - img.w / 2) * pan
  const cy = img.h / 2 + (focus.y * img.h - img.h / 2) * pan
  const sx = clampTo(cx - sw / 2, 0, img.w - sw)
  const sy = clampTo(cy - sh / 2, 0, img.h - sh)
  return { sx, sy, sw, sh }
}

/** Smooth start and finish for motion. */
export function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

/** Ken Burns: even scenes zoom in, odd scenes zoom out, so cuts don't feel repetitive. */
export function kenBurns(index: number, progress: number): { zoom: number; pan: number } {
  const e = ease(progress)
  return index % 2 === 0 ? { zoom: 1.02 + 0.1 * e, pan: 0.15 + 0.55 * e } : { zoom: 1.12 - 0.1 * e, pan: 0.7 - 0.45 * e }
}

function clampTo(n: number, lo: number, hi: number): number {
  return Math.min(Math.max(n, lo), Math.max(lo, hi))
}
