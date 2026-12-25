"use client"

import { useState, type Dispatch } from "react"
import type { Flag } from "@/engine/checks"
import { MAX_TOTAL, MIN_TOTAL, templateScript, totalSeconds } from "@/engine/script"
import type { Listing, SceneKind } from "@/engine/types"
import type { Action, State } from "./state"

const KIND_LABEL: Record<SceneKind, string> = { hook: "Hook", feature: "Feature", photo: "Photo", specs: "Specs", price: "Price", inspect: "Inspection" }

function FlagList({ flags }: { flags: Flag[] }) {
  if (!flags.length) return null
  return (
    <ul className="m-0 grid list-none gap-1 p-0 text-sm">
      {flags.map((f, i) => (
        <li key={i} className={f.level === "error" ? "text-[#9b1c1c]" : "text-[#7a4b00]"}>
          <strong>{f.level === "error" ? "Fix: " : "Check: "}</strong>
          {f.message}
        </li>
      ))}
    </ul>
  )
}

export function ScriptStep({ state, listing, flags, claudeOn, dispatch }: { state: State; listing: Listing; flags: Flag[]; claudeOn: boolean | null; dispatch: Dispatch<Action> }) {
  const [writer, setWriter] = useState<"template" | "claude">("template")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const total = totalSeconds(state.script)
  const errors = flags.filter((f) => f.level === "error")
  const general = flags.filter((f) => f.scene === undefined)
  const canApprove = !errors.length && state.approver.trim().length > 0 && state.script.scenes.length > 0

  async function write() {
    setError(null)
    if (writer === "template") {
      dispatch({ type: "script", script: templateScript(listing), info: { writer: "template" } })
      return
    }
    setBusy(true)
    try {
      const res = await fetch("/api/script", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "write", writer, listing }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `The server answered ${res.status}.`)
      dispatch({ type: "script", script: data.script, info: { writer: data.script.source, model: data.model, notice: data.notice, note: data.note } })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <wa-select label="Who writes the script" value={writer} onChange={(e) => setWriter((e.target as HTMLSelectElement).value as "template" | "claude")}>
          <wa-option value="template">Template: built from the listing by code, no AI</wa-option>
          <wa-option value="claude" disabled={claudeOn === false}>
            {claudeOn === false ? "Claude: off on this demo (no API key)" : "Claude: AI-written, checked the same way"}
          </wa-option>
        </wa-select>
        <wa-button variant="brand" loading={busy} onClick={write}>
          Write the script
        </wa-button>
      </div>
      {claudeOn === false && <p className="m-0 text-sm text-muted">The AI writer is switched off here, so the template writes every script. It uses only the listing&apos;s own facts.</p>}
      {error && (
        <wa-callout variant="danger">
          <strong>The script wasn&apos;t written.</strong> {error}
        </wa-callout>
      )}
      {state.scriptInfo.notice && <wa-callout variant="warning">{state.scriptInfo.notice}</wa-callout>}
      <p className="m-0 text-sm text-muted">
        Written by {state.scriptInfo.writer === "claude" ? `Claude (${state.scriptInfo.model ?? "model not reported"})` : "the template (code, no AI)"}.
        {state.scriptInfo.note ? ` Note for you: ${state.scriptInfo.note}` : ""}
      </p>

      <ol className="m-0 grid list-none gap-3 p-0" aria-label="Scenes">
        {state.script.scenes.map((s, i) => {
          const mine = flags.filter((f) => f.scene === i)
          const photo = listing.photos.find((p) => p.id === s.photoId)
          return (
            <li key={i} className="card grid gap-3 p-3 sm:grid-cols-[96px_minmax(0,1fr)]" data-scene={i}>
              <div className="flex items-start gap-3 sm:block">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- photos may be the visitor's own blob: URLs
                  <img src={photo.thumb ?? photo.src} alt="" width={96} height={64} loading="lazy" className="h-16 w-24 rounded-lg object-cover" />
                ) : (
                  <span className="grid h-16 w-24 place-items-center rounded-lg bg-limestone text-xs text-muted">No photo</span>
                )}
                <p className="m-0 mt-1 text-sm font-semibold">
                  {i + 1}. {KIND_LABEL[s.kind]}
                </p>
              </div>
              <div className="stack grid gap-2">
                <wa-textarea
                  label={`Caption for scene ${i + 1}`}
                  rows={2}
                  resize="auto"
                  value={s.caption}
                  onInput={(e) => dispatch({ type: "scene", index: i, patch: { caption: (e.target as HTMLTextAreaElement).value } })}
                ></wa-textarea>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem]">
                  <wa-select label="Photo" value={s.photoId} onChange={(e) => dispatch({ type: "scene", index: i, patch: { photoId: (e.target as HTMLSelectElement).value } })}>
                    {listing.photos.map((p) => (
                      <wa-option key={p.id} value={p.id}>
                        {p.alt || p.id}
                      </wa-option>
                    ))}
                  </wa-select>
                  <wa-input
                    label="Seconds"
                    type="number"
                    min={1}
                    max={10}
                    step={0.1}
                    value={String(s.seconds)}
                    onInput={(e) => {
                      const v = Number((e.target as HTMLInputElement).value)
                      if (Number.isFinite(v) && v > 0) dispatch({ type: "scene", index: i, patch: { seconds: Math.round(v * 10) / 10 } })
                    }}
                  ></wa-input>
                </div>
                <FlagList flags={mine} />
                <div className="flex flex-wrap gap-2">
                  <wa-button size="s" appearance="plain" disabled={i === 0} onClick={() => dispatch({ type: "move", index: i, by: -1 })}>
                    Move up<span className="sr-only"> scene {i + 1}</span>
                  </wa-button>
                  <wa-button size="s" appearance="plain" disabled={i === state.script.scenes.length - 1} onClick={() => dispatch({ type: "move", index: i, by: 1 })}>
                    Move down<span className="sr-only"> scene {i + 1}</span>
                  </wa-button>
                  <wa-button size="s" appearance="plain" variant="danger" onClick={() => dispatch({ type: "remove", index: i })}>
                    Remove<span className="sr-only"> scene {i + 1}</span>
                  </wa-button>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <div>
        <wa-button appearance="outlined" onClick={() => dispatch({ type: "add" })}>
          Add a scene
        </wa-button>
      </div>

      <div className="card grid gap-3 p-4" aria-live="polite">
        <p className="m-0">
          <strong>
            {state.script.scenes.length} scenes, {total} s with the {state.script.endSeconds} s end card.
          </strong>{" "}
          {total >= MIN_TOTAL && total <= MAX_TOTAL ? "Inside the 30 to 45 second range." : `Keep it between ${MIN_TOTAL} and ${MAX_TOTAL} seconds.`}
        </p>
        <FlagList flags={general} />
        <p className="m-0 text-sm">
          {errors.length ? `${errors.length} problem${errors.length === 1 ? "" : "s"} to fix before it can be approved.` : "Every caption passes the checks."}
        </p>
      </div>

      <div className="card grid gap-3 p-4">
        <h3 className="m-0 text-lg">Approve the script</h3>
        <p className="m-0 text-sm text-muted">Nothing is rendered until a person has read every caption against the listing. Any edit after approval withdraws it.</p>
        {state.approved ? (
          <wa-callout variant="success">
            Approved by <strong>{state.approved.by}</strong> at {new Date(state.approved.at).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" })}. Go to “Make the video”.
          </wa-callout>
        ) : (
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <wa-input label="Approved by" placeholder="Your name" value={state.approver} onInput={(e) => dispatch({ type: "approver", name: (e.target as HTMLInputElement).value })}></wa-input>
            <wa-button variant="success" disabled={!canApprove} onClick={() => dispatch({ type: "approve" })}>
              Approve the script
            </wa-button>
          </div>
        )}
      </div>
    </div>
  )
}
