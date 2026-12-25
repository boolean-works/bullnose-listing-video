import type { Listing, Price } from "./types"

const AUD = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 })

export function aud(n: number): string {
  return AUD.format(n)
}

/** The price exactly as the listing states it. Captions that mention a price must use this wording. */
export function priceLabel(p: Price): string {
  switch (p.kind) {
    case "offers-over":
      return `Offers over ${aud(p.amount)}`
    case "fixed":
      return aud(p.amount)
    case "range":
      return `${aud(p.amount)} to ${aud(p.to)}`
    case "auction":
      return `Auction ${p.label}`
    case "contact":
      return "Contact the agent for price"
  }
}

export function kindWord(l: Pick<Listing, "kind">): string {
  return l.kind === "house" ? "home" : l.kind
}

/** "4 bed · 2 bath · 2 car · 612 m² block" */
export function specsLine(l: Pick<Listing, "beds" | "baths" | "cars" | "land">): string {
  const parts = [`${l.beds} bed`, `${l.baths} bath`, `${l.cars} car`]
  if (l.land) parts.push(`${l.land} m² block`)
  return parts.join(" · ")
}

export function words(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length
}

export function lowerFirst(s: string): string {
  return s ? s[0].toLowerCase() + s.slice(1) : s
}
