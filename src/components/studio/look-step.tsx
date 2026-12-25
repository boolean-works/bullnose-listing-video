"use client"

import type { Dispatch } from "react"
import { contrast } from "@/engine/colour"
import type { Brand } from "@/engine/types"
import type { Action } from "./state"

const SWATCHES = "#0f2a44; #1f4d3a; #5b2a86; #a63d1c; #222222; #f2c14e; #e8b4a0; #9fd3c7"

const hex = (e: Event) => {
  const v = (e.target as HTMLInputElement).value
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null
}

export function LookStep({ brand, dispatch }: { brand: Brand; dispatch: Dispatch<Action> }) {
  const ratio = contrast(brand.colour, brand.onColour)
  return (
    <div className="grid gap-5">
      <p className="m-0 text-muted">The agency&apos;s colours go on the name badge, the caption accent, the price card and the end card. Text on the brand colour switches between white and black, whichever reads better.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <wa-color-picker
          label="Brand colour"
          hint="Name badge and end card"
          value={brand.colour}
          swatches={SWATCHES}
          without-format-toggle
          onChange={(e) => {
            const v = hex(e)
            if (v) dispatch({ type: "brand", patch: { colour: v } })
          }}
        ></wa-color-picker>
        <wa-color-picker
          label="Accent colour"
          hint="Price card, kicker and caption bar"
          value={brand.accent}
          swatches={SWATCHES}
          without-format-toggle
          onChange={(e) => {
            const v = hex(e)
            if (v) dispatch({ type: "brand", patch: { accent: v } })
          }}
        ></wa-color-picker>
      </div>
      <div className="card flex flex-wrap items-center gap-4 p-4">
        <span className="inline-flex min-h-11 items-center rounded-full px-4 font-bold" style={{ background: brand.colour, color: brand.onColour }}>
          {brand.agency || "Agency name"}
        </span>
        <span className="inline-flex min-h-11 items-center rounded-lg px-4 font-bold text-black" style={{ background: brand.accent }}>
          Price card
        </span>
        <p className="m-0 text-sm text-muted">
          Text on the brand colour: {brand.onColour === "#ffffff" ? "white" : "black"}, contrast {ratio.toFixed(1)}:1 (WCAG AA asks for 4.5:1).
        </p>
      </div>
    </div>
  )
}
