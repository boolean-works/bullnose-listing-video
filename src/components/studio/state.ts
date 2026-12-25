import { checkScript, type Flag } from "@/engine/checks"
import { textOn } from "@/engine/colour"
import { templateScript } from "@/engine/script"
import type { Aspect, Brand, Listing, Scene, Script } from "@/engine/types"
import type { Engine, Rendered } from "@/render/job"

export type Mode = "sample" | "own"

export type RenderState =
  | { status: "idle" }
  | { status: "running"; progress: number; stage: "loading" | "drawing" | "encoding"; engine: Engine }
  | { status: "done"; result: Rendered; url: string }
  | { status: "failed"; message: string }

export interface State {
  mode: Mode
  sample: Listing
  own: Listing
  script: Script
  /** Who wrote it and anything they said, shown above the scenes. */
  scriptInfo: { writer: "template" | "claude"; model?: string; notice?: string; note?: string | null }
  approved: { by: string; at: string } | null
  approver: string
  preview: Aspect
  formats: Aspect[]
  forceFfmpeg: boolean
  renders: Partial<Record<Aspect, RenderState>>
}

export function current(s: Pick<State, "mode" | "sample" | "own">): Listing {
  return s.mode === "sample" ? s.sample : s.own
}

export function flagsFor(s: State): Flag[] {
  return checkScript(s.script, current(s))
}

export function initial(sample: Listing): State {
  return {
    mode: "sample",
    sample,
    own: { ...sample, id: "own", sample: false, photos: [], features: [], inspection: undefined, agent: { name: "", phone: "", email: "" }, brand: { ...sample.brand, agency: "" } },
    script: templateScript(sample),
    scriptInfo: { writer: "template" },
    approved: null,
    approver: "",
    preview: "9:16",
    formats: ["9:16"],
    forceFfmpeg: false,
    renders: {},
  }
}

export type Action =
  | { type: "mode"; mode: Mode }
  | { type: "own"; listing: Listing }
  | { type: "brand"; patch: Partial<Brand> }
  | { type: "script"; script: Script; info: State["scriptInfo"] }
  | { type: "scene"; index: number; patch: Partial<Scene> }
  | { type: "move"; index: number; by: -1 | 1 }
  | { type: "remove"; index: number }
  | { type: "add" }
  | { type: "approver"; name: string }
  | { type: "approve" }
  | { type: "unapprove" }
  | { type: "preview"; aspect: Aspect }
  | { type: "formats"; formats: Aspect[] }
  | { type: "forceFfmpeg"; on: boolean }
  | { type: "render"; aspect: Aspect; state: RenderState }

/** Any change to what the video says or shows withdraws the approval: a person approves the final words. */
function edited(s: State, patch: Partial<State>): State {
  return { ...s, ...patch, approved: null }
}

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "mode": {
      const next = { ...s, mode: a.mode }
      const listing = current(next)
      // Switching listing starts from the template script for that listing.
      return listing.photos.length ? edited(next, { script: templateScript(listing), scriptInfo: { writer: "template" } }) : edited(next, {})
    }
    case "own": {
      const next = { ...s, own: a.listing }
      // Scenes pointing at removed photos move to the first photo; the checks still run on the result.
      const ids = new Set(a.listing.photos.map((p) => p.id))
      const first = a.listing.photos[0]?.id
      const scenes = first ? s.script.scenes.map((x) => (ids.has(x.photoId) ? x : { ...x, photoId: first })) : s.script.scenes
      return edited(next, { script: { ...s.script, scenes } })
    }
    case "brand": {
      // Look changes apply to the listing on screen; each listing keeps its own brand.
      const key = s.mode === "sample" ? "sample" : "own"
      const brand: Brand = { ...s[key].brand, ...a.patch }
      if (a.patch.colour) brand.onColour = textOn(a.patch.colour)
      return edited(s, { [key]: { ...s[key], brand } })
    }
    case "script":
      return edited(s, { script: a.script, scriptInfo: a.info })
    case "scene":
      return edited(s, { script: { ...s.script, scenes: s.script.scenes.map((x, i) => (i === a.index ? { ...x, ...a.patch } : x)) } })
    case "move": {
      const scenes = [...s.script.scenes]
      const j = a.index + a.by
      if (j < 0 || j >= scenes.length) return s
      ;[scenes[a.index], scenes[j]] = [scenes[j], scenes[a.index]]
      return edited(s, { script: { ...s.script, scenes } })
    }
    case "remove":
      return edited(s, { script: { ...s.script, scenes: s.script.scenes.filter((_, i) => i !== a.index) } })
    case "add": {
      const listing = current(s)
      const photo = listing.photos[s.script.scenes.length % Math.max(1, listing.photos.length)]
      if (!photo) return s
      return edited(s, { script: { ...s.script, scenes: [...s.script.scenes, { kind: "photo", photoId: photo.id, caption: "", seconds: 3.5 }] } })
    }
    case "approver":
      return { ...s, approver: a.name }
    case "approve":
      if (!s.approver.trim() || flagsFor(s).some((f) => f.level === "error")) return s
      return { ...s, approved: { by: s.approver.trim(), at: new Date().toISOString() } }
    case "unapprove":
      return { ...s, approved: null }
    case "preview":
      return { ...s, preview: a.aspect }
    case "formats":
      return { ...s, formats: a.formats }
    case "forceFfmpeg":
      return { ...s, forceFfmpeg: a.on }
    case "render":
      return { ...s, renders: { ...s.renders, [a.aspect]: a.state } }
  }
}
