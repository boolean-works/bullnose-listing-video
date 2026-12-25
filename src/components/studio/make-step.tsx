"use client"

import { useEffect, useRef, useState, type Dispatch } from "react"
import type { Assets } from "@/engine/draw"
import { ASPECTS } from "@/engine/layout"
import { timeline } from "@/engine/timeline"
import type { Aspect, Listing, Script } from "@/engine/types"
import { loadFonts, loadPictures } from "@/render/assets"
import { Cancelled, engineFor, render, type Engine } from "@/render"
import type { Action, State } from "./state"

const LABEL: Record<Aspect, string> = { "9:16": "Vertical 9:16 (1080×1920) for Reels, TikTok and Shorts", "1:1": "Square 1:1 (1080×1080) for feeds", "16:9": "Wide 16:9 (1920×1080) for YouTube and websites" }
const SHORT: Record<Aspect, string> = { "9:16": "9x16", "1:1": "1x1", "16:9": "16x9" }
const ENGINE: Record<Engine, string> = { webcodecs: "WebCodecs (the browser's own H.264 encoder)", ffmpeg: "ffmpeg.wasm (FFmpeg in WebAssembly)" }

function mb(bytes: number) {
  return `${(bytes / 1_000_000).toFixed(1)} MB`
}

function fileName(l: Listing, a: Aspect) {
  const place = l.suburb.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "listing"
  return `${place}-${l.beds}-bed-${SHORT[a]}.mp4`
}

export function MakeStep({ state, listing, script, fonts, dispatch }: { state: State; listing: Listing; script: Script; fonts: Assets["fonts"]; dispatch: Dispatch<Action> }) {
  const [auto, setAuto] = useState<Engine | null>(null)
  const [running, setRunning] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const urls = useRef<string[]>([])

  useEffect(() => {
    engineFor("9:16").then(setAuto, () => setAuto("ffmpeg"))
  }, [])
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const ready = Boolean(state.approved)

  async function make() {
    if (!state.approved || !state.formats.length) return
    setRunning(true)
    abort.current = new AbortController()
    try {
      await loadFonts(fonts)
      const pictures = await loadPictures(listing.photos, abort.current.signal)
      const tl = timeline(script)
      for (const aspect of ASPECTS.filter((a) => state.formats.includes(a))) {
        const chosen: Engine | "auto" = state.forceFfmpeg ? "ffmpeg" : "auto"
        const which = chosen === "auto" ? await engineFor(aspect) : chosen
        dispatch({ type: "render", aspect, state: { status: "running", progress: 0, stage: which === "ffmpeg" ? "loading" : "drawing", engine: which } })
        let last = 0
        try {
          const result = await render(
            {
              listing,
              timeline: tl,
              aspect,
              assets: { pictures, fonts },
              signal: abort.current.signal,
              onProgress: (p, stage) => {
                const now = performance.now()
                if (now - last < 120 && p < 1) return
                last = now
                dispatch({ type: "render", aspect, state: { status: "running", progress: p, stage, engine: which } })
              },
            },
            chosen,
          )
          const url = URL.createObjectURL(result.blob)
          urls.current.push(url)
          dispatch({ type: "render", aspect, state: { status: "done", result, url } })
        } catch (e) {
          dispatch({ type: "render", aspect, state: e instanceof Cancelled ? { status: "idle" } : { status: "failed", message: (e as Error).message } })
          if (e instanceof Cancelled) break
        }
      }
    } catch (e) {
      for (const aspect of state.formats) dispatch({ type: "render", aspect, state: { status: "failed", message: (e as Error).message } })
    } finally {
      setRunning(false)
      abort.current = null
    }
  }

  return (
    <div className="grid gap-5">
      {!ready && (
        <wa-callout variant="warning">
          <strong>Approve the script first.</strong> A person reads every caption against the listing before a video is made. It&apos;s on the Script step.
        </wa-callout>
      )}
      <fieldset className="card grid gap-2 p-4">
        <legend className="px-1 font-semibold">Formats</legend>
        {ASPECTS.map((a) => (
          <wa-checkbox
            key={a}
            checked={state.formats.includes(a)}
            onChange={(e) => {
              const on = (e.target as HTMLInputElement).checked
              dispatch({ type: "formats", formats: on ? [...new Set([...state.formats, a])] : state.formats.filter((x) => x !== a) })
            }}
          >
            {LABEL[a]}
          </wa-checkbox>
        ))}
      </fieldset>
      <div className="card grid gap-2 p-4">
        <p className="m-0" data-encoder={auto ?? "checking"}>
          <strong>Encoder in this browser:</strong> {auto === null ? "checking…" : ENGINE[auto]}
          {auto === "ffmpeg" && !state.forceFfmpeg ? ". This browser can't encode H.264 itself, so the fallback runs: slower, and it downloads a 35 MB encoder first." : "."}
        </p>
        <wa-checkbox checked={state.forceFfmpeg} onChange={(e) => dispatch({ type: "forceFfmpeg", on: (e.target as HTMLInputElement).checked })}>
          Use the ffmpeg.wasm fallback instead (slower, downloads 35 MB)
        </wa-checkbox>
        <p className="m-0 text-sm text-muted">Everything runs on this device. The photos and the finished video never leave your browser.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <wa-button variant="brand" size="l" disabled={!ready || running || !state.formats.length} onClick={make}>
          Make the video{state.formats.length > 1 ? "s" : ""}
        </wa-button>
        {running && (
          <wa-button appearance="outlined" onClick={() => abort.current?.abort()}>
            Cancel
          </wa-button>
        )}
      </div>

      <ul className="m-0 grid list-none gap-4 p-0" aria-label="Videos">
        {ASPECTS.filter((a) => state.renders[a] && state.renders[a]?.status !== "idle").map((a) => {
          const r = state.renders[a]!
          return (
            <li
              key={a}
              className="card grid gap-3 p-4"
              data-render={a}
              data-status={r.status}
              {...(r.status === "done" ? { "data-ms": r.result.ms, "data-bytes": r.result.bytes, "data-engine": r.result.engine, "data-codec": r.result.codec, "data-frames": r.result.frames, "data-load-ms": r.result.loadMs ?? 0 } : {})}
            >
              <h3 className="m-0 text-lg">{LABEL[a].split(" (")[0]}</h3>
              {r.status === "running" && (
                <div className="grid gap-2" role="status">
                  <wa-progress-bar value={Math.round(r.progress * 100)} label={`Making the ${a} video`}></wa-progress-bar>
                  <p className="m-0 text-sm text-muted">
                    {r.stage === "loading" ? "Downloading the ffmpeg.wasm encoder" : r.stage === "encoding" ? "Encoding" : "Drawing and encoding frames"}: {Math.round(r.progress * 100)}% · {r.engine === "webcodecs" ? "WebCodecs" : "ffmpeg.wasm"}
                  </p>
                </div>
              )}
              {r.status === "failed" && (
                <wa-callout variant="danger">
                  <strong>This video wasn&apos;t made.</strong> {r.message}
                </wa-callout>
              )}
              {r.status === "done" && (
                <div className="grid gap-3 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
                  <video src={r.url} controls playsInline muted className="w-full rounded-xl bg-night" aria-label={`The finished ${a} video`} />
                  <div className="grid content-start gap-2">
                    <p className="m-0" role="status">
                      <strong>Ready.</strong> {r.result.seconds.toFixed(1)} s, {r.result.width}×{r.result.height}, {mb(r.result.bytes)}.
                    </p>
                    <p className="m-0 text-sm text-muted">
                      Made in {(r.result.ms / 1000).toFixed(1)} s on this device with {r.result.engine === "webcodecs" ? "WebCodecs" : "ffmpeg.wasm"} ({r.result.codec}), {(r.result.seconds / (r.result.ms / 1000)).toFixed(1)}× real time.
                    </p>
                    <a className="btn btn-primary w-fit" href={r.url} download={fileName(listing, a)}>
                      Download the MP4 ({mb(r.result.bytes)})
                    </a>
                    <p className="m-0 text-sm text-muted">Silent by design: the captions carry it. Add music from the platform&apos;s licensed library when you post.</p>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
