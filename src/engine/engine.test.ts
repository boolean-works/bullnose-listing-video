import assert from "node:assert/strict"
import { test } from "node:test"
import { blocking, checkScript, listingNumbers, numbersIn } from "./checks"
import { drawFrame, endBoxes, endCardRuns, type Ctx } from "./draw"
import { priceLabel, specsLine } from "./format"
import { ASPECTS, coverCrop, layoutFor, wrap } from "./layout"
import { fitDuration, MAX_TOTAL, MIN_TOTAL, roomFor, secondsFor, templateScript, totalSeconds } from "./script"
import { at, FADE, FPS, timeline } from "./timeline"
import { FIXTURE as L } from "./fixture"

test("price labels follow the listing's own wording", () => {
  assert.equal(priceLabel({ kind: "offers-over", amount: 1150000 }), "Offers over $1,150,000")
  assert.equal(priceLabel({ kind: "range", amount: 1100000, to: 1200000 }), "$1,100,000 to $1,200,000")
  assert.equal(priceLabel({ kind: "auction", label: "Sat 30 Jan, 11am" }), "Auction Sat 30 Jan, 11am")
  assert.equal(specsLine(L), "4 bed · 2 bath · 2 car · 612 m² block")
})

test("features find their rooms by label or keyword", () => {
  assert.equal(roomFor({ text: "Stone island bench" }), "kitchen")
  assert.equal(roomFor({ text: "Below-ground pool" }), "pool")
  assert.equal(roomFor({ text: "900 m to the beach" }), "area")
  assert.equal(roomFor({ text: "Something", room: "dining" }), "dining")
  assert.equal(roomFor({ text: "Solar panels" }), undefined)
})

test("template script: hook with location, features on their room photos, specs, price, inspection", () => {
  const s = templateScript(L)
  assert.equal(s.source, "template")
  assert.equal(s.scenes[0].kind, "hook")
  assert.equal(s.scenes[0].caption, "4-bed home in Testville, 900 m to the beach")
  assert.equal(s.scenes[0].photoId, "ext")
  const kitchen = s.scenes.find((x) => x.caption.startsWith("Stone island"))
  assert.equal(kitchen?.photoId, "kit")
  assert.equal(s.scenes.find((x) => x.caption.startsWith("Below-ground pool"))?.photoId, "pool")
  assert.deepEqual(s.scenes.slice(-3).map((x) => x.kind), ["specs", "price", "inspect"])
  assert.equal(s.scenes.at(-2)?.caption, "Offers over $1,150,000")
  const t = totalSeconds(s)
  assert.ok(t >= MIN_TOTAL && t <= MAX_TOTAL, `total ${t}`)
  assert.deepEqual(checkScript(s, L).filter((f) => f.level === "error"), [])
})

test("features each get their own photo; price and inspection prefer outdoor shots", () => {
  const s = templateScript(L)
  const featureIds = s.scenes.filter((x) => x.kind === "hook" || x.kind === "feature").map((x) => x.photoId)
  assert.equal(new Set(featureIds).size, featureIds.length)
  const room = (id: string) => L.photos.find((p) => p.id === id)?.room
  assert.ok(["pool", "outdoor", "exterior"].includes(room(s.scenes.find((x) => x.kind === "price")!.photoId)!))
  assert.ok(["exterior", "outdoor"].includes(room(s.scenes.find((x) => x.kind === "inspect")!.photoId)!))
})

test("a short listing is stretched to 30 s, a long one trimmed to 45 s", () => {
  const short = templateScript({ ...L, features: [], inspection: undefined })
  assert.ok(totalSeconds(short) >= MIN_TOTAL, String(totalSeconds(short)))
  assert.ok(short.scenes.some((x) => x.kind === "photo" && x.caption === "Kitchen"))
  assert.deepEqual(checkScript(short, L).filter((f) => f.level === "error"), [])
  // One photo and nothing to say can't honestly fill 30 s: the check says so instead of padding.
  const bare = { ...L, features: [], inspection: undefined, photos: [L.photos[0]] }
  assert.ok(checkScript(templateScript(bare), bare).some((f) => f.kind === "duration"))
  const many = { ...L, features: Array.from({ length: 12 }, (_, i) => ({ text: `A feature that takes a fair few words to read aloud, number ${i}` })) }
  const long = templateScript(many)
  assert.ok(totalSeconds(long) <= MAX_TOTAL)
  const fitted = fitDuration({ scenes: Array.from({ length: 12 }, () => ({ kind: "feature" as const, caption: "x", photoId: "ext", seconds: 6 })), endSeconds: 4, source: "template" })
  assert.ok(totalSeconds(fitted) <= MAX_TOTAL)
})

test("reading time grows with words and stays inside the scene limits", () => {
  assert.equal(secondsFor("Hi"), 3)
  assert.ok(secondsFor("Stone island bench and butler's pantry with a second sink") > 3)
  assert.equal(secondsFor(Array(60).fill("word").join(" ")), 6.5)
})

test("numbers: only the listing's own figures are allowed", () => {
  assert.deepEqual(numbersIn("Offers over $1,150,000 on 612 m²"), [1150000, 612])
  const known = listingNumbers(L)
  for (const n of [4, 2, 612, 1150000, 900, 6.6, 9, 10, 30]) assert.ok(known.has(n), String(n))
  const s = templateScript(L)
  const bad = { ...s, scenes: s.scenes.map((x, i) => (i === 1 ? { ...x, caption: "5 bedrooms and a 700 m² block" } : x)) }
  const flags = checkScript(bad, L)
  const f = flags.find((x) => x.kind === "number-not-in-listing")
  assert.equal(f?.scene, 1)
  assert.match(f?.message ?? "", /5, 700 aren't in the listing/)
  assert.ok(blocking(flags))
})

test("price must match the listing exactly", () => {
  const s = templateScript(L)
  const edit = (caption: string) => ({ ...s, scenes: s.scenes.map((x) => (x.kind === "price" ? { ...x, caption } : x)) })
  assert.ok(checkScript(edit("From $1,150,000"), L).some((f) => f.kind === "price-wording"))
  assert.ok(!checkScript(edit("Offers over $1,150,000"), L).some((f) => f.kind === "price-wording"))
  const auction = { ...L, price: { kind: "auction" as const, label: "Sat 30 Jan, 11am" } }
  const a = templateScript(auction)
  const withDollar = { ...a, scenes: a.scenes.map((x) => (x.kind === "price" ? { ...x, caption: "Expect $1,150,000" } : x)) }
  assert.match(checkScript(withDollar, auction).find((f) => f.kind === "price-wording")?.message ?? "", /no advertised price/)
})

test("promises block, superlatives and pressure warn", () => {
  const s = templateScript(L)
  const edit = (caption: string) => checkScript({ ...s, scenes: s.scenes.map((x, i) => (i === 1 ? { ...x, caption } : x)) }, L)
  assert.equal(edit("Guaranteed capital growth").filter((f) => f.kind === "promise").length, 2)
  assert.ok(blocking(edit("Guaranteed capital growth")))
  const warn = edit("The best street, won't last")
  assert.ok(warn.some((f) => f.kind === "superlative" && f.level === "warn"))
  assert.ok(warn.some((f) => f.kind === "pressure" && f.level === "warn"))
  assert.ok(!blocking(warn))
})

test("empty captions, missing photos, long captions and bad totals are caught", () => {
  const s = templateScript(L)
  const flags = checkScript({ ...s, scenes: [{ ...s.scenes[0], caption: " " }, { ...s.scenes[1], photoId: "nope" }, { ...s.scenes[2], caption: "x".repeat(120) }], endSeconds: 4 }, L)
  for (const k of ["caption-empty", "photo-missing", "caption-long", "duration"]) assert.ok(flags.some((f) => f.kind === k), k)
})

test("timeline: frames, cross-fades and the end card", () => {
  const s = templateScript(L)
  const tl = timeline(s)
  assert.equal(tl.frames, Math.round(totalSeconds(s) * FPS))
  assert.equal(tl.items.at(-1)?.kind, "end")
  const first = tl.items[0]
  assert.equal(at(tl, 0).item, first)
  assert.equal(at(tl, 0).incoming, undefined)
  const mid = at(tl, first.end - FADE / 2)
  assert.equal(mid.item, first)
  assert.ok(mid.incoming && Math.abs(mid.incoming.alpha - 0.5) < 1e-6)
  assert.equal(at(tl, tl.total + 5).item.kind, "end")
})

test("wrap: greedy lines, long words split, overflow ends in an ellipsis", () => {
  const m = (s: string) => s.length * 10
  assert.deepEqual(wrap("one two three four", 90, m).lines, ["one two", "three", "four"])
  assert.deepEqual(wrap("abcdefghijkl", 50, m).lines, ["abcde", "fghij", "kl"])
  const o = wrap("one two three four five six", 90, m, 2)
  assert.equal(o.overflow, true)
  assert.equal(o.lines.length, 2)
  assert.ok(o.lines[1].endsWith("…"))
})

test("cover crop fills the frame, zooms and stays inside the photo", () => {
  const img = { w: 2000, h: 1333 }
  for (const a of ASPECTS) {
    const L2 = layoutFor(a)
    for (const zoom of [1, 1.12]) {
      for (const focus of [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 0.5, y: 0.5 }]) {
        const c = coverCrop(img, L2, zoom, focus, 1)
        assert.ok(Math.abs(c.sw / c.sh - L2.w / L2.h) < 1e-9)
        assert.ok(c.sx >= 0 && c.sy >= 0 && c.sx + c.sw <= img.w + 1e-9 && c.sy + c.sh <= img.h + 1e-9)
      }
    }
  }
  const c1 = coverCrop(img, layoutFor("9:16"), 1, { x: 0.5, y: 0.5 }, 0)
  const c2 = coverCrop(img, layoutFor("9:16"), 1.25, { x: 0.5, y: 0.5 }, 0)
  assert.ok(Math.abs(c2.sw - c1.sw / 1.25) < 1e-9)
})

test("safe zones sit inside every frame", () => {
  for (const a of ASPECTS) {
    const l = layoutFor(a)
    assert.ok(l.safe.x >= 0 && l.safe.y >= 0 && l.safe.x + l.safe.w <= l.w && l.safe.y + l.safe.h <= l.h)
    assert.equal(l.caption.bottom, l.safe.y + l.safe.h)
  }
})

/** A context that records calls and measures text as 0.55 em per character. */
function fakeCtx() {
  const calls: string[] = []
  let size = 10
  const grad = { addColorStop: () => {} }
  const stack: number[] = []
  const ctx = {
    globalAlpha: 1, fillStyle: "", textAlign: "left", textBaseline: "alphabetic",
    get font() { return `${size}px x` },
    set font(v: string) { size = Number(/(\d+(?:\.\d+)?)px/.exec(v)?.[1] ?? 10) },
    save: () => (calls.push("save"), stack.push(ctx.globalAlpha)), restore: () => (calls.push("restore"), (ctx.globalAlpha = stack.pop() ?? 1)),
    drawImage: () => calls.push("drawImage"), fillRect: () => calls.push("fillRect"),
    fillText: (s: string) => calls.push(ctx.globalAlpha > 0 ? `text:${s}` : `text-at-zero-alpha:${s}`), measureText: (s: string) => ({ width: s.length * size * 0.55 }),
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arcTo() {}, fill() {}, translate() {}, setTransform() {},
    createLinearGradient: () => grad,
  }
  return { ctx: ctx as unknown as Ctx, calls }
}

test("drawFrame paints every scene and the end card in all three formats", () => {
  const s = templateScript({ ...L, sample: true })
  const tl = timeline(s)
  const pictures = new Map(L.photos.map((p) => [p.id, { source: {} as CanvasImageSource, w: p.width, h: p.height }]))
  for (const a of ASPECTS) {
    const { ctx, calls } = fakeCtx()
    const frame = { listing: { ...L, sample: true }, timeline: tl, layout: layoutFor(a), assets: { pictures, fonts: { display: "D", body: "B" } } }
    for (let f = 0; f < tl.frames; f += 15) drawFrame(ctx, frame, f / FPS)
    const texts = calls.filter((c) => c.startsWith("text:")).map((c) => c.slice(5)).join(" ")
    assert.match(texts, /4-bed home in Testville/)
    assert.match(texts, /Offers over \$1,150,000/)
    assert.match(texts, /Sam Example/)
    assert.match(texts, /Sample listing/)
    assert.ok(calls.filter((c) => c === "drawImage").length > 10)
    assert.equal(calls.filter((c) => c === "save").length, calls.filter((c) => c === "restore").length)
  }
})

test("brand colours get readable text", async () => {
  const { contrast, textOn } = await import("./colour")
  assert.equal(Math.round(contrast("#ffffff", "#000000")), 21)
  assert.equal(textOn("#0f2a44"), "#ffffff")
  assert.equal(textOn("#f2c14e"), "#000000")
  for (const c of ["#0f2a44", "#f2c14e", "#b4441f", "#777777", "#00ff00"]) assert.ok(contrast(c, textOn(c)) >= 4.5, c)
})

test("drawing a frame never leaves the canvas faded for the next one", () => {
  const s = templateScript({ ...L, sample: true })
  const tl = timeline(s)
  const pictures = new Map(L.photos.map((p) => [p.id, { source: {} as CanvasImageSource, w: p.width, h: p.height }]))
  const { ctx } = fakeCtx()
  const frame = { listing: { ...L, sample: true }, timeline: tl, layout: layoutFor("9:16"), assets: { pictures, fonts: { display: "D", body: "B" } } }
  for (let f = 0; f < tl.frames; f++) {
    drawFrame(ctx, frame, f / FPS)
    assert.equal((ctx as unknown as { globalAlpha: number }).globalAlpha, 1, `after frame ${f}`)
  }
})

test("text is never drawn at zero alpha (WebKit then blanks that font for good)", () => {
  const s = templateScript({ ...L, sample: true })
  const tl = timeline(s)
  const pictures = new Map(L.photos.map((p) => [p.id, { source: {} as CanvasImageSource, w: p.width, h: p.height }]))
  for (const a of ASPECTS) {
    const { ctx, calls } = fakeCtx()
    const frame = { listing: { ...L, sample: true }, timeline: tl, layout: layoutFor(a), assets: { pictures, fonts: { display: "D", body: "B" } } }
    for (let f = 0; f < tl.frames; f++) drawFrame(ctx, frame, f / FPS)
    assert.deepEqual(calls.filter((c) => c.startsWith("text-at-zero-alpha:")), [], a)
  }
})

test("end card text fits the panel and never overlaps, in every format", () => {
  const measure = (t: string, font: string) => t.length * Number(/(\d+)px/.exec(font)?.[1] ?? 10) * 0.56
  const fonts = { display: "D", body: "B" }
  const long = { ...L, sample: true, brand: { ...L.brand, agency: "Coastal Limestone Property Partners" }, agent: { ...L.agent, email: "samantha.longname@example.com" }, price: { kind: "range" as const, amount: 1100000, to: 1200000 } }
  for (const listing of [{ ...L, sample: true }, long, { ...L, inspection: undefined }]) {
    for (const a of ASPECTS) {
      const lay = layoutFor(a)
      const runs = endCardRuns(listing, lay, fonts, measure)
      const { panel } = endBoxes(lay)
      for (let i = 0; i < runs.length; i++) {
        const r = runs[i]
        assert.ok(r.x >= panel.x && r.x + measure(r.text, r.font) <= panel.x + panel.w + 1e-6, `${a} ${r.text} fits across`)
        assert.ok(r.y - r.size >= panel.y && r.y <= Math.min(panel.y + panel.h, lay.safe.y + lay.safe.h), `${a} ${r.text} fits down`)
        if (i > 0) assert.ok(r.y - r.size * 0.8 >= runs[i - 1].y, `${a} "${r.text}" overlaps "${runs[i - 1].text}"`)
      }
      if (listing.sample) assert.ok(runs.some((r) => r.text.startsWith("Sample listing")), a)
      if (a === "9:16")
        for (const r of runs) {
          assert.ok(r.x + measure(r.text, r.font) <= lay.safe.x + lay.safe.w + 1e-6, `clear of the right-hand buttons: ${r.text}`)
          assert.ok(r.y - r.size >= lay.safe.y, `below the top bar: ${r.text}`)
        }
    }
  }
})

test("NSW price rules: no offers over, ranges within 10%", () => {
  const nsw = { ...L, state: "NSW" }
  const s = templateScript(nsw)
  assert.ok(checkScript(s, nsw).some((f) => f.kind === "price-rule" && f.level === "error"))
  const wide = { ...nsw, price: { kind: "range" as const, amount: 1000000, to: 1150000 } }
  assert.ok(checkScript(templateScript(wide), wide).some((f) => f.kind === "price-rule"))
  const ok = { ...nsw, price: { kind: "range" as const, amount: 1000000, to: 1100000 } }
  assert.ok(!checkScript(templateScript(ok), ok).some((f) => f.kind === "price-rule"))
  assert.ok(!checkScript(templateScript(L), L).some((f) => f.kind === "price-rule"), "WA has no such rule")
})

test("vertical safe zone follows Meta's 14% / 35% / 6% guidance", () => {
  const l = layoutFor("9:16")
  assert.deepEqual([l.safe.x, l.safe.y, l.safe.x + l.safe.w, l.safe.y + l.safe.h], [65, 269, 1015, 1248])
})
