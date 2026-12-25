"use client"

import { useEffect, useRef, useState } from "react"
import { drawFrame, type Assets, type Ctx } from "@/engine/draw"
import { ASPECTS, layoutFor } from "@/engine/layout"
import { timeline as makeTimeline } from "@/engine/timeline"
import type { Aspect, Listing, Script } from "@/engine/types"
import { loadFonts } from "@/render/assets"
import { usePictures } from "./use-pictures"

const SCALE = 0.5
const ASPECT_LABEL: Record<Aspect, string> = { "9:16": "Vertical 9:16", "1:1": "Square 1:1", "16:9": "Wide 16:9" }

function clock(t: number) {
  const m = Math.floor(t / 60)
  const s = t - m * 60
  return `${String(m).padStart(2, "0")}:${s.toFixed(1).padStart(4, "0")}`
}

/**
 * The live preview. It runs the same drawFrame as the encoder, at half size, so what you see is what the MP4 will
 * contain. Paused by default; play loops the video.
 */
export function Preview({ listing, script, aspect, fonts, onAspect }: { listing: Listing; script: Script; aspect: Aspect; fonts: Assets["fonts"]; onAspect: (a: Aspect) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // The preview draws at half size, so it uses the lighter preview copies of the photos.
  const { pictures, error } = usePictures(listing.photos.map((p) => ({ ...p, src: p.preview ?? p.src })))
  const [fontsReady, setFontsReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0.6)
  const tl = makeTimeline(script)
  const L = layoutFor(aspect)
  const time = Math.min(t, tl.total)

  useEffect(() => {
    loadFonts(fonts).then(() => setFontsReady(true), () => setFontsReady(true))
  }, [fonts])

  // Draw the current frame whenever anything it depends on changes.
  useEffect(() => {
    const c = canvas.current
    if (!c || !pictures || !fontsReady) return
    const ctx = c.getContext("2d", { alpha: false }) as unknown as Ctx | null
    if (!ctx) return
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
    drawFrame(ctx, { listing, timeline: tl, layout: L, assets: { pictures, fonts } }, time)
  })

  // Playback: advance the clock with the display's frame rate and loop at the end.
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setT((x) => (x + dt >= tl.total ? 0 : x + dt))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, tl.total])

  const label = `Preview of the ${ASPECT_LABEL[aspect].toLowerCase()} video at ${clock(time)}`
  return (
    <div className="grid gap-3">
      <div className={`mx-auto w-full ${aspect === "9:16" ? "max-w-[220px] lg:max-w-[300px]" : aspect === "1:1" ? "max-w-[320px] lg:max-w-[420px]" : "max-w-[560px]"}`}>
        <div className="relative overflow-hidden rounded-2xl bg-night shadow-lg" style={{ aspectRatio: `${L.w} / ${L.h}` }}>
          <canvas ref={canvas} width={L.w * SCALE} height={L.h * SCALE} className="block h-full w-full" role="img" aria-label={label} />
          {!pictures && (
            <p className="absolute inset-0 m-0 grid place-items-center p-6 text-center text-sm text-white" role="status">
              {error ?? "Loading the photos…"}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <wa-button size="s" appearance="outlined" onClick={() => setPlaying((p) => !p)}>
          {playing ? "Pause" : "Play"}
        </wa-button>
        <label className="flex min-w-0 flex-1 items-center gap-2">
          <span className="sr-only">Position in the video</span>
          <input
            type="range"
            min={0}
            max={tl.total}
            step={0.1}
            value={time}
            onChange={(e) => {
              setPlaying(false)
              setT(Number(e.target.value))
            }}
            className="h-11 min-w-0 flex-1 accent-clay"
          />
        </label>
        <span className="mono text-sm text-muted" aria-hidden="true">
          {clock(time)} / {clock(tl.total)}
        </span>
      </div>
      <wa-radio-group label="Preview format" orientation="horizontal" value={aspect} onChange={(e) => onAspect((e.target as HTMLInputElement).value as Aspect)}>
        {ASPECTS.map((a) => (
          <wa-radio key={a} value={a} appearance="button">
            {ASPECT_LABEL[a]}
          </wa-radio>
        ))}
      </wa-radio-group>
    </div>
  )
}
