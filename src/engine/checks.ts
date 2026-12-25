import { priceLabel, words } from "./format"
import { MAX_SCENES, MAX_TOTAL, MIN_TOTAL, totalSeconds } from "./script"
import type { Listing, Script } from "./types"

export type FlagKind =
  | "number-not-in-listing"
  | "price-wording"
  | "promise"
  | "superlative"
  | "pressure"
  | "caption-long"
  | "caption-empty"
  | "too-fast"
  | "photo-missing"
  | "duration"
  | "too-many-scenes"
  | "price-rule"

export interface Flag {
  kind: FlagKind
  /** Errors block rendering; warnings are shown but don't. */
  level: "error" | "warn"
  /** The scene it's about, or undefined for the whole script. */
  scene?: number
  message: string
}

const RULES: { kind: FlagKind; level: Flag["level"]; re: RegExp; why: string }[] = [
  { kind: "promise", level: "error", re: /\bguarantee[ds]?\b/i, why: "a guarantee the agency can't back" },
  { kind: "promise", level: "error", re: /capital growth|rental (yield|return)s?|investment returns?|\byields?\b/i, why: "an investment claim, which needs evidence" },
  { kind: "superlative", level: "warn", re: /\b(best|cheapest|lowest price|finest|number one|no\.? ?1)\b/i, why: "a superlative that needs proof" },
  { kind: "pressure", level: "warn", re: /won'?t last|must sell|act fast|hurry|desperate|last chance/i, why: "pressure wording" },
]

/** Every number in a piece of text, commas removed. "$1,150,000" → 1150000, "612 m²" → 612. */
export function numbersIn(s: string): number[] {
  return [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, ""))).filter((n) => Number.isFinite(n))
}

/** Numbers the listing itself states. A caption may use only these. */
export function listingNumbers(l: Listing): Set<number> {
  const out = new Set<number>([l.beds, l.baths, l.cars])
  if (l.land) out.add(l.land)
  const p = l.price
  if (p.kind === "offers-over" || p.kind === "fixed") out.add(p.amount)
  if (p.kind === "range") {
    out.add(p.amount)
    out.add(p.to)
  }
  for (const t of [...l.features.map((f) => f.text), l.inspection ?? "", p.kind === "auction" ? p.label : ""]) for (const n of numbersIn(t)) out.add(n)
  return out
}

/**
 * Checks a script against the listing before it can be rendered. The same checks run on the template script,
 * on Claude's script and on every edit a person makes, in the browser and again on the server.
 */
export function checkScript(script: Pick<Script, "scenes" | "endSeconds">, l: Listing): Flag[] {
  const flags: Flag[] = []
  const known = listingNumbers(l)
  const price = priceLabel(l.price)
  const photoIds = new Set(l.photos.map((p) => p.id))

  if (script.scenes.length > MAX_SCENES) flags.push({ kind: "too-many-scenes", level: "error", message: `${script.scenes.length} scenes; keep it to ${MAX_SCENES} or fewer.` })

  script.scenes.forEach((s, i) => {
    const text = s.caption.trim()
    if (!text) {
      flags.push({ kind: "caption-empty", level: "error", scene: i, message: "This scene has no caption." })
      return
    }
    const unknown = [...new Set(numbersIn(text).filter((n) => !known.has(n)))]
    if (unknown.length) flags.push({ kind: "number-not-in-listing", level: "error", scene: i, message: `${unknown.map(String).join(", ")} ${unknown.length === 1 ? "isn't" : "aren't"} in the listing. Use the listing's own figures.` })
    if (text.includes("$") && !text.includes(price)) {
      flags.push({
        kind: "price-wording",
        level: "error",
        scene: i,
        message: l.price.kind === "auction" || l.price.kind === "contact" ? "This listing has no advertised price, so a caption can't show one." : `Show the price exactly as listed: “${price}”.`,
      })
    }
    for (const r of RULES) {
      const m = text.match(r.re)
      if (m) flags.push({ kind: r.kind, level: r.level, scene: i, message: `“${m[0]}” is ${r.why}.` })
    }
    if (text.length > 110) flags.push({ kind: "caption-long", level: "error", scene: i, message: `${text.length} characters; keep captions under 110 so they fit on screen.` })
    else if (text.length > 70) flags.push({ kind: "caption-long", level: "warn", scene: i, message: `${text.length} characters; it may run to three lines.` })
    if (s.seconds < 1 + words(text) / 3) flags.push({ kind: "too-fast", level: "warn", scene: i, message: `${s.seconds} s is short for ${words(text)} words; viewers may not finish reading.` })
    if (!photoIds.has(s.photoId)) flags.push({ kind: "photo-missing", level: "error", scene: i, message: "This scene's photo isn't in the listing." })
  })

  // NSW's underquoting guidance bans "offers over" style prices and caps a range at 10%. WA has no such rule.
  if (l.state.trim().toUpperCase() === "NSW") {
    if (l.price.kind === "offers-over") flags.push({ kind: "price-rule", level: "error", message: "NSW agents can't advertise a price as “offers over”. Use a single price or a range of 10% or less." })
    if (l.price.kind === "range" && l.price.to > l.price.amount * 1.1) flags.push({ kind: "price-rule", level: "error", message: "In NSW a price range can be at most 10% wide." })
  }

  const total = totalSeconds(script)
  if (total < MIN_TOTAL || total > MAX_TOTAL) flags.push({ kind: "duration", level: "error", message: `The video runs ${total} s; keep it between ${MIN_TOTAL} and ${MAX_TOTAL} s.` })
  return flags
}

export function blocking(flags: Flag[]): boolean {
  return flags.some((f) => f.level === "error")
}
