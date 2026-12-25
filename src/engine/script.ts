import { kindWord, lowerFirst, priceLabel, specsLine, words } from "./format"
import type { Feature, Listing, Photo, Room, Scene, Script } from "./types"

/** The finished video, end card included, must run between these. */
export const MIN_TOTAL = 30
export const MAX_TOTAL = 45
export const END_SECONDS = 4
export const MIN_SCENE = 3
export const MAX_SCENE = 6.5
export const MAX_SCENES = 12
/** Features shown, at most. More makes the video feel like a slideshow. */
const MAX_FEATURES = 5

const ROOM_WORDS: [Room, RegExp][] = [
  ["kitchen", /kitchen|bench|island|pantry|cooktop|oven/i],
  ["pool", /\bpool\b|\bspa\b/i],
  ["outdoor", /alfresco|garden|yard|patio|deck|outdoor|lawn|veggie|courtyard/i],
  ["bedroom", /bed ?room|main suite|master|robe|bunk/i],
  ["bathroom", /bath|ensuite|shower|vanity|powder/i],
  ["living", /living|lounge|family room|theatre|fireplace|study/i],
  ["dining", /dining/i],
  ["area", /beach|park|school|caf[eé]|station|train|bus|shops|walk|\bm to\b|\bkm\b|minutes/i],
]

/** Captions for photo-only scenes, used to fill a short video with photos not shown yet. */
export const ROOM_LABEL: Record<Room, string> = {
  exterior: "Street front",
  living: "Living",
  kitchen: "Kitchen",
  dining: "Dining",
  bedroom: "Bedroom",
  bathroom: "Bathroom",
  outdoor: "Outdoor living",
  pool: "Pool",
  area: "The area",
  other: "Inside",
}

/** Which room a feature belongs to: its own label, else the first keyword match. */
export function roomFor(f: Feature): Room | undefined {
  if (f.room) return f.room
  return ROOM_WORDS.find(([, re]) => re.test(f.text))?.[0]
}

/** Reading time: about 2.5 words a second plus a beat to take in the photo, kept between the scene limits. */
export function secondsFor(caption: string): number {
  return clamp(round1(1.2 + words(caption) / 2.5), MIN_SCENE, MAX_SCENE)
}

/** Picks photos without repeats while there are unused ones left. */
class PhotoPicker {
  private used = new Set<string>()
  constructor(private photos: Photo[]) {}
  has(id: string): boolean {
    return this.used.has(id)
  }
  take(...rooms: (Room | undefined)[]): Photo {
    for (const room of rooms) {
      if (!room) continue
      const p = this.photos.find((x) => x.room === room && !this.used.has(x.id))
      if (p) return this.mark(p)
    }
    const unused = this.photos.find((x) => !this.used.has(x.id))
    if (unused) return this.mark(unused)
    // Everything has been shown once: reuse the closest match, else the first photo.
    const reuse = rooms.map((r) => this.photos.find((x) => x.room === r)).find(Boolean)
    return reuse ?? this.photos[0]
  }
  /** For the closing scenes: a photo of these rooms even if it was shown already, before any other room. */
  prefer(...rooms: Room[]): Photo {
    for (const room of rooms) {
      const unused = this.photos.find((x) => x.room === room && !this.used.has(x.id))
      if (unused) return this.mark(unused)
    }
    for (const room of rooms) {
      const shown = this.photos.find((x) => x.room === room)
      if (shown) return shown
    }
    return this.take()
  }
  private mark(p: Photo): Photo {
    this.used.add(p.id)
    return p
  }
}

/**
 * The no-AI script: built only from the listing's own facts, in a fixed order.
 * Hook (with the location line if there is one), up to five features each on its room's photo,
 * the specs, the price as stated, the inspection time, then the end card.
 */
export function templateScript(l: Listing): Script {
  if (!l.photos.length) throw new Error("A listing needs at least one photo")
  const pick = new PhotoPicker(l.photos)
  const features = l.features.filter((f) => f.text.trim())
  const location = features.find((f) => roomFor(f) === "area")
  const rest = features.filter((f) => f !== location).slice(0, MAX_FEATURES)

  const scene = (kind: Scene["kind"], caption: string, photo: Photo): Scene => ({ kind, caption, photoId: photo.id, seconds: secondsFor(caption) })
  const hook = `${l.beds}-bed ${kindWord(l)} in ${l.suburb}${location ? `, ${lowerFirst(location.text)}` : ""}`
  const scenes: Scene[] = [scene("hook", hook, pick.take("exterior"))]
  for (const f of rest) scenes.push(scene("feature", f.text, pick.take(roomFor(f))))
  // Too short to reach the minimum? Show photos not used yet, captioned with their room, before the specs.
  const estimate = () => scenes.reduce((n, x) => n + x.seconds, 0) + END_SECONDS + MIN_SCENE * (l.inspection ? 3 : 2)
  for (const p of l.photos) {
    if (estimate() >= MIN_TOTAL) break
    if (pick.has(p.id)) continue
    scenes.push(scene("photo", ROOM_LABEL[p.room], pick.take(p.room)))
  }
  scenes.push(scene("specs", specsLine(l), pick.take("living", "outdoor", "exterior")))
  scenes.push(scene("price", priceLabel(l.price), pick.prefer("pool", "outdoor", "exterior")))
  if (l.inspection) scenes.push(scene("inspect", `Inspect ${l.inspection}`, pick.prefer("exterior", "outdoor")))

  return fitDuration({ scenes, endSeconds: END_SECONDS, source: "template" })
}

export function totalSeconds(s: Pick<Script, "scenes" | "endSeconds">): number {
  return round1(s.scenes.reduce((n, x) => n + x.seconds, 0) + s.endSeconds)
}

/**
 * Brings a script inside 30 to 45 seconds: drops features from the end while it is too long,
 * then stretches every scene evenly (up to the scene limit) and lastly the end card while it is too short.
 */
export function fitDuration(s: Script): Script {
  let scenes = s.scenes.map((x) => ({ ...x }))
  let endSeconds = s.endSeconds
  while (totalSeconds({ scenes, endSeconds }) > MAX_TOTAL) {
    const i = scenes.findLastIndex((x) => x.kind === "feature")
    if (i < 0) break
    scenes = scenes.filter((_, j) => j !== i)
  }
  if (totalSeconds({ scenes, endSeconds }) > MAX_TOTAL) {
    const k = (MAX_TOTAL - endSeconds) / scenes.reduce((n, x) => n + x.seconds, 0)
    scenes = scenes.map((x) => ({ ...x, seconds: Math.max(MIN_SCENE, floor1(x.seconds * k)) }))
  }
  for (let guard = 0; guard < 50 && totalSeconds({ scenes, endSeconds }) < MIN_TOTAL; guard++) {
    const short = scenes.filter((x) => x.seconds < MAX_SCENE)
    const gap = MIN_TOTAL - totalSeconds({ scenes, endSeconds })
    if (!short.length) {
      endSeconds = Math.min(8, round1(endSeconds + gap))
      break
    }
    const each = Math.max(0.1, Math.ceil((gap / short.length) * 10) / 10)
    scenes = scenes.map((x) => (x.seconds < MAX_SCENE ? { ...x, seconds: Math.min(MAX_SCENE, round1(x.seconds + each)) } : x))
  }
  return { ...s, scenes, endSeconds }
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n))
}
export function round1(n: number): number {
  return Math.round(n * 10) / 10
}
function floor1(n: number): number {
  return Math.floor(n * 10) / 10
}
