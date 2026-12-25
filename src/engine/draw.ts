import { priceLabel } from "./format"
import { coverCrop, kenBurns, wrap, type Box, type Layout } from "./layout"
import { at, type Item, type Timeline } from "./timeline"
import type { Listing } from "./types"

/** The 2D context methods the renderer uses. Both canvas kinds satisfy it, and so does the test fake. */
export type Ctx = Pick<
  CanvasRenderingContext2D,
  | "save" | "restore" | "drawImage" | "fillRect" | "fillText" | "measureText" | "beginPath" | "closePath" | "moveTo" | "lineTo"
  | "arcTo" | "fill" | "createLinearGradient" | "translate" | "setTransform"
> & {
  globalAlpha: number
  fillStyle: string | CanvasGradient | CanvasPattern
  font: string
  textAlign: CanvasTextAlign
  textBaseline: CanvasTextBaseline
}

export interface Picture {
  source: CanvasImageSource
  w: number
  h: number
}

export interface Assets {
  pictures: Map<string, Picture>
  /** CSS font-family strings, already loaded (document.fonts.load) before the first frame. */
  fonts: { display: string; body: string }
}

export interface Frame {
  listing: Listing
  timeline: Timeline
  layout: Layout
  assets: Assets
}

/** Draws the frame at time t (seconds). Deterministic: the same inputs always give the same pixels. */
export function drawFrame(ctx: Ctx, f: Frame, t: number): void {
  const m = at(f.timeline, t)
  // Canvas state carries over between calls: start every frame from the same state.
  ctx.globalAlpha = 1
  ctx.save()
  drawItem(ctx, f, m.item, m.local, m.progress)
  ctx.restore()
  if (m.incoming && m.incoming.alpha > 0) {
    ctx.save()
    ctx.globalAlpha = m.incoming.alpha
    drawItem(ctx, f, m.incoming.item, 0, 0)
    ctx.restore()
  }
}

function drawItem(ctx: Ctx, f: Frame, item: Item, local: number, progress: number) {
  if (item.kind === "end") return drawEnd(ctx, f, local)
  const { layout: L, listing } = f
  const pic = f.assets.pictures.get(item.scene.photoId) ?? [...f.assets.pictures.values()][0]
  const photo = listing.photos.find((p) => p.id === item.scene.photoId) ?? listing.photos[0]
  ctx.fillStyle = "#111"
  ctx.fillRect(0, 0, L.w, L.h)
  if (pic) {
    const { zoom, pan } = kenBurns(item.index, progress)
    const c = coverCrop({ w: pic.w, h: pic.h }, L, zoom, photo.focus, pan)
    ctx.drawImage(pic.source, c.sx, c.sy, c.sw, c.sh, 0, 0, L.w, L.h)
  }
  scrims(ctx, L)
  brandChip(ctx, f)

  const appear = Math.min(1, Math.max(0, (local - 0.1) / 0.35))
  if (appear <= 0) return
  ctx.save()
  ctx.globalAlpha *= appear
  ctx.translate(0, (1 - appear) * 18)
  if (item.scene.kind === "price") priceCard(ctx, f, item.scene.caption)
  else {
    const top = captionCard(ctx, f, item.scene.caption)
    if (item.scene.kind === "hook") kicker(ctx, f, `For sale · ${listing.suburb} ${listing.state}`, top)
  }
  ctx.restore()
}

/** Dark gradients at the top and bottom so white text stays readable on any photo. */
function scrims(ctx: Ctx, L: Layout) {
  const top = ctx.createLinearGradient(0, 0, 0, L.safe.y + 160)
  top.addColorStop(0, "rgba(0,0,0,0.55)")
  top.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = top
  ctx.fillRect(0, 0, L.w, L.safe.y + 160)
  const from = L.caption.bottom - L.h * 0.38
  const bottom = ctx.createLinearGradient(0, from, 0, L.h)
  bottom.addColorStop(0, "rgba(0,0,0,0)")
  bottom.addColorStop(1, "rgba(0,0,0,0.6)")
  ctx.fillStyle = bottom
  ctx.fillRect(0, from, L.w, L.h - from)
}

function brandChip(ctx: Ctx, f: Frame) {
  const { layout: L, listing, assets } = f
  const size = L.brand.size
  ctx.font = `700 ${size}px ${assets.fonts.body}`
  const text = listing.brand.agency
  const w = ctx.measureText(text).width + size * 1.1
  const h = size * 1.8
  ctx.fillStyle = listing.brand.colour
  roundRect(ctx, { x: L.safe.x, y: L.safe.y, w, h }, h / 2)
  ctx.fillStyle = listing.brand.onColour
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  paintText(ctx, text, L.safe.x + size * 0.55, L.safe.y + h / 2 + 1)
}

/** The caption card, bottom-anchored inside the safe zone. Returns the card's top edge. */
function captionCard(ctx: Ctx, f: Frame, caption: string): number {
  const { layout: L, assets } = f
  const c = L.caption
  ctx.font = `700 ${c.size}px ${assets.fonts.display}`
  const maxText = L.safe.w - c.padX * 2
  const { lines } = wrap(caption, maxText, (s) => ctx.measureText(s).width, c.maxLines)
  const textW = Math.max(...lines.map((s) => ctx.measureText(s).width))
  const h = lines.length * c.lineHeight + c.padY * 2
  const box = { x: L.safe.x, y: c.bottom - h, w: Math.min(L.safe.w, textW + c.padX * 2), h }
  ctx.fillStyle = "rgba(17,17,17,0.82)"
  roundRect(ctx, box, c.radius)
  ctx.fillStyle = f.listing.brand.accent
  ctx.fillRect(box.x, box.y + c.radius, 8, box.h - c.radius * 2)
  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  lines.forEach((s, i) => paintText(ctx, s, box.x + c.padX, box.y + c.padY + c.lineHeight * (i + 1) - c.lineHeight * 0.24))
  return box.y
}

function kicker(ctx: Ctx, f: Frame, text: string, cardTop: number) {
  const { layout: L, assets, listing } = f
  const size = Math.round(L.caption.size * 0.52)
  ctx.font = `700 ${size}px ${assets.fonts.body}`
  const w = ctx.measureText(text.toUpperCase()).width + size * 1.2
  const h = size * 1.9
  const box = { x: L.safe.x, y: cardTop - h - 14, w, h }
  ctx.fillStyle = listing.brand.accent
  roundRect(ctx, box, 10)
  ctx.fillStyle = "#111111"
  ctx.textAlign = "left"
  ctx.textBaseline = "middle"
  paintText(ctx, text.toUpperCase(), box.x + size * 0.6, box.y + h / 2 + 1)
}

function priceCard(ctx: Ctx, f: Frame, caption: string) {
  const { layout: L, assets, listing } = f
  const size = L.price.size
  ctx.font = `800 ${size}px ${assets.fonts.display}`
  const { lines } = wrap(caption, L.safe.w - 80, (s) => ctx.measureText(s).width, 3)
  const lh = size * 1.18
  const h = lines.length * lh + 80
  const box = { x: L.safe.x, y: L.caption.bottom - h, w: L.safe.w, h }
  ctx.fillStyle = listing.brand.accent
  roundRect(ctx, box, L.caption.radius)
  ctx.fillStyle = "#111111"
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  lines.forEach((s, i) => paintText(ctx, s, box.x + 40, box.y + 40 + lh * (i + 1) - lh * 0.22))
}

export interface TextRun {
  text: string
  x: number
  /** Baseline. */
  y: number
  size: number
  font: string
  alpha: number
}

/** Where the end card's photo and panel go in each format. */
export function endBoxes(L: Layout): { photo: Box; panel: Box; card: boolean } {
  // Vertical: the photo fills the frame and the details sit on a brand-coloured card inside the safe zone, so the
  // app's own buttons and captions only ever cover the photo.
  if (L.aspect === "9:16") return { photo: { x: 0, y: 0, w: L.w, h: L.h }, panel: { ...L.safe }, card: true }
  if (L.aspect === "16:9") {
    const w = Math.round(L.w * 0.5)
    return { photo: { x: 0, y: 0, w, h: L.h }, panel: { x: w, y: 0, w: L.w - w, h: L.h }, card: false }
  }
  const h = Math.round(L.h * 0.34)
  return { photo: { x: 0, y: 0, w: L.w, h }, panel: { x: 0, y: h, w: L.w, h: L.h - h }, card: false }
}

/**
 * The end card's text, laid out top-down (agency, price, inspection, agent, phone, email) with the sample note
 * pinned to the bottom of the safe area. If they would collide, every size steps down until they fit.
 * Pure, so tests can check nothing overlaps.
 */
export function endCardRuns(listing: Listing, L: Layout, fonts: Assets["fonts"], measure: (text: string, font: string) => number): TextRun[] {
  const { panel, card } = endBoxes(L)
  const wide = L.aspect === "16:9"
  const pad = card ? 60 : wide ? 96 : L.safe.x
  const x = panel.x + pad
  const right = card || wide ? panel.x + panel.w - pad : L.safe.x + L.safe.w
  const maxW = right - x
  const bottom = Math.min(panel.y + panel.h, L.safe.y + L.safe.h) - (card ? 56 : wide ? 72 : 24)
  const top = wide ? 140 : card ? 84 : 64

  for (let scale = 1; scale > 0.5; scale -= 0.05) {
    const E = { title: Math.round(L.end.title * scale), body: Math.round(L.end.body * scale), small: Math.round(L.end.small * Math.max(scale, 0.85)) }
    const runs: TextRun[] = []
    let y = panel.y + top * scale
    const add = (text: string, size: number, weight: number, family: string, gapAfter: number, maxLines = 2) => {
      const font = `${weight} ${size}px ${family}`
      for (const line of wrap(text, maxW, (t) => measure(t, font), maxLines).lines) {
        y += size * 1.15
        runs.push({ text: line, x, y, size, font, alpha: 1 })
      }
      y += gapAfter * scale
    }
    add(listing.brand.agency, E.small, 700, fonts.body, 16, 1)
    add(priceLabel(listing.price), E.title, 800, fonts.display, 24)
    if (listing.inspection) add(`Inspect ${listing.inspection}`, E.body, 600, fonts.body, 28)
    add(listing.agent.name, E.body, 700, fonts.body, 6, 1)
    add(listing.agent.phone, E.body, 500, fonts.body, 6, 1)
    add(listing.agent.email, Math.round(E.small * 1.2), 500, fonts.body, 0, 1)
    const contentBottom = y

    if (listing.sample) {
      const font = `500 ${E.small}px ${fonts.body}`
      const lines = wrap("Sample listing: the agency, agent and home are fictional. Photos from Pexels.", maxW, (t) => measure(t, font), 3).lines
      const lh = E.small * 1.3
      const firstBaseline = bottom - (lines.length - 1) * lh
      if (firstBaseline - E.small - 24 < contentBottom) continue
      lines.forEach((line, i) => runs.push({ text: line, x, y: firstBaseline + i * lh, size: E.small, font, alpha: 0.85 }))
    } else if (contentBottom > bottom) continue
    return runs
  }
  throw new Error("The end card text doesn't fit; shorten the agency or agent details.")
}

/** The end card: the exterior photo, then the agency, price, inspection and agent on the brand colour. */
function drawEnd(ctx: Ctx, f: Frame, local: number) {
  const { layout: L, listing, assets } = f
  const { photo: photoBox, panel, card } = endBoxes(L)
  const exterior = listing.photos.find((p) => p.room === "exterior") ?? listing.photos[0]
  const pic = exterior && assets.pictures.get(exterior.id)
  ctx.fillStyle = listing.brand.colour
  ctx.fillRect(0, 0, L.w, L.h)
  if (pic) {
    const c = coverCrop({ w: pic.w, h: pic.h }, photoBox, 1.04 + Math.min(local, 4) * 0.01, exterior.focus, 0.5)
    ctx.drawImage(pic.source, c.sx, c.sy, c.sw, c.sh, photoBox.x, photoBox.y, photoBox.w, photoBox.h)
  }
  if (card) {
    ctx.fillStyle = listing.brand.colour
    roundRect(ctx, panel, 28)
  }
  const measure = (t: string, font: string) => {
    ctx.font = font
    return ctx.measureText(t).width
  }
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = listing.brand.onColour
  for (const r of endCardRuns(listing, L, assets.fonts, measure)) {
    ctx.save()
    ctx.globalAlpha *= r.alpha
    ctx.font = r.font
    paintText(ctx, r.text, r.x, r.y)
    ctx.restore()
  }
}

/**
 * fillText, skipped when nothing would show. WebKit (seen in Playwright's WebKit build, 24 Dec 2026) caches a blank
 * glyph run when text is drawn at alpha 0, and every later draw of that font and size comes out empty.
 */
function paintText(ctx: Ctx, s: string, x: number, y: number) {
  if (ctx.globalAlpha > 0) ctx.fillText(s, x, y)
}

function roundRect(ctx: Ctx, b: Box, r: number) {
  const rr = Math.min(r, b.w / 2, b.h / 2)
  ctx.beginPath()
  ctx.moveTo(b.x + rr, b.y)
  ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, rr)
  ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, rr)
  ctx.arcTo(b.x, b.y + b.h, b.x, b.y, rr)
  ctx.arcTo(b.x, b.y, b.x + b.w, b.y, rr)
  ctx.closePath()
  ctx.fill()
}
