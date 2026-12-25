"use client"

import "./kit"
import { useEffect, useReducer, useState } from "react"
import { body, display } from "@/app/fonts"
import type { Listing } from "@/engine/types"
import { ListingStep } from "./listing-step"
import { LookStep } from "./look-step"
import { MakeStep } from "./make-step"
import { Preview } from "./preview"
import { ScriptStep } from "./script-step"
import { current, flagsFor, initial, reducer } from "./state"

const FONTS = { display: display.style.fontFamily, body: body.style.fontFamily }
type Tab = "listing" | "script" | "look" | "make"

export function Studio({ sample }: { sample: Listing }) {
  const [state, dispatch] = useReducer(reducer, sample, initial)
  const [tab, setTab] = useState<Tab>("listing")
  const [claudeOn, setClaudeOn] = useState<boolean | null>(null)
  const listing = current(state)
  const flags = flagsFor(state)
  const errors = flags.filter((f) => f.level === "error").length

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((s: { claude: boolean }) => setClaudeOn(s.claude), () => setClaudeOn(false))
  }, [])

  const hasPhotos = listing.photos.length > 0
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
      <section aria-label="Steps" className="min-w-0">
        <h2 className="sr-only">Steps</h2>
        <wa-tab-group active={tab} onwa-tab-show={(e) => setTab(String(e.detail.name) as Tab)}>
          <wa-tab slot="nav" panel="listing">
            1 Listing
          </wa-tab>
          <wa-tab slot="nav" panel="script">
            2 Script{errors ? ` (${errors})` : state.approved ? " ✓" : ""}
          </wa-tab>
          <wa-tab slot="nav" panel="look">
            3 Look
          </wa-tab>
          <wa-tab slot="nav" panel="make">
            4 Video
          </wa-tab>
          <wa-tab-panel name="listing">
            <ListingStep mode={state.mode} listing={listing} own={state.own} dispatch={dispatch} />
          </wa-tab-panel>
          <wa-tab-panel name="script">
            {hasPhotos ? <ScriptStep state={state} listing={listing} flags={flags} claudeOn={claudeOn} dispatch={dispatch} /> : <p className="m-0">Add at least one photo on the Listing step first.</p>}
          </wa-tab-panel>
          <wa-tab-panel name="look">
            <LookStep brand={listing.brand} dispatch={dispatch} />
          </wa-tab-panel>
          <wa-tab-panel name="make">
            {hasPhotos ? <MakeStep state={state} listing={listing} script={state.script} fonts={FONTS} dispatch={dispatch} /> : <p className="m-0">Add at least one photo on the Listing step first.</p>}
          </wa-tab-panel>
        </wa-tab-group>
      </section>
      <aside aria-label="Preview" className="order-first min-w-0 lg:order-none lg:sticky lg:top-4">
        <h2 className="mb-3 mt-0 text-lg">Preview</h2>
        {hasPhotos ? (
          <Preview listing={listing} script={state.script} aspect={state.preview} fonts={FONTS} onAspect={(aspect) => dispatch({ type: "preview", aspect })} />
        ) : (
          <p className="card m-0 p-6 text-muted">Add photos to see the video here.</p>
        )}
      </aside>
    </div>
  )
}
