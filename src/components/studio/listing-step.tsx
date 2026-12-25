"use client"

import Link from "next/link"
import { useId, useRef, useState, type Dispatch } from "react"
import { priceLabel, specsLine } from "@/engine/format"
import type { Listing, Photo, Price, Room } from "@/engine/types"
import type { Action, Mode } from "./state"

const ROOMS: [Room, string][] = [
  ["exterior", "Street front"],
  ["living", "Living"],
  ["kitchen", "Kitchen"],
  ["dining", "Dining"],
  ["bedroom", "Bedroom"],
  ["bathroom", "Bathroom"],
  ["outdoor", "Outdoor living"],
  ["pool", "Pool"],
  ["area", "The area"],
  ["other", "Other"],
]
const MAX_PHOTOS = 15
const MAX_BYTES = 25 * 1024 * 1024
const TYPES = ["image/jpeg", "image/png", "image/webp"]

const val = (e: Event) => (e.target as HTMLInputElement).value
const num = (e: Event) => {
  const n = Number(val(e))
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0
}

/** The visitor's photos: read in the browser and kept there as object URLs. Nothing is uploaded. */
function PhotoDrop({ photos, onChange }: { photos: Photo[]; onChange: (p: Photo[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const hint = useId()
  const [over, setOver] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  async function add(files: FileList | File[]) {
    setProblem(null)
    const list = [...files]
    const skipped: string[] = []
    const added: Photo[] = []
    for (const f of list) {
      if (photos.length + added.length >= MAX_PHOTOS) {
        skipped.push(`${f.name} (${MAX_PHOTOS} photos at most)`)
        continue
      }
      if (!TYPES.includes(f.type)) {
        skipped.push(`${f.name} (not a JPEG, PNG or WebP)`)
        continue
      }
      if (f.size > MAX_BYTES) {
        skipped.push(`${f.name} (over 25 MB)`)
        continue
      }
      try {
        const bmp = await createImageBitmap(f)
        const id = `p${Date.now().toString(36)}${added.length}`
        added.push({ id, src: URL.createObjectURL(f), room: photos.length + added.length === 0 ? "exterior" : "other", alt: f.name.replace(/\.[a-z]+$/i, "").slice(0, 60), width: bmp.width, height: bmp.height, focus: { x: 0.5, y: 0.5 } })
        bmp.close()
      } catch {
        skipped.push(`${f.name} (couldn't be read as an image)`)
      }
    }
    if (skipped.length) setProblem(`Skipped: ${skipped.join("; ")}.`)
    if (added.length) onChange([...photos, ...added])
  }

  return (
    <div className="grid gap-3">
      <div
        className={`grid place-items-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center ${over ? "border-clay bg-clay-50" : "border-line bg-white"}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (e.dataTransfer.files.length) void add(e.dataTransfer.files)
        }}
      >
        <p className="m-0 font-semibold">Drop photos here</p>
        <p id={hint} className="m-0 text-sm text-muted">
          JPEG, PNG or WebP, up to {MAX_PHOTOS}. They stay in this browser: nothing is uploaded. The video crops and pans them but never alters them, so use photos that show the home as it is.
        </p>
        <input
          ref={input}
          type="file"
          accept={TYPES.join(",")}
          multiple
          className="sr-only"
          id="photo-input"
          aria-describedby={hint}
          onChange={(e) => {
            if (e.target.files?.length) void add(e.target.files)
            e.target.value = ""
          }}
        />
        <label htmlFor="photo-input" className="btn btn-quiet cursor-pointer">
          Choose photos
        </label>
      </div>
      {problem && <wa-callout variant="warning">{problem}</wa-callout>}
      {photos.length > 0 && (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2" aria-label="Your photos">
          {photos.map((p, i) => (
            <li key={p.id} className="card grid grid-cols-[88px_minmax(0,1fr)] gap-3 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: URL */}
              <img src={p.src} alt="" width={88} height={66} className="h-[66px] w-[88px] rounded-lg object-cover" />
              <div className="stack grid gap-2">
                <wa-select label={`Room, photo ${i + 1}`} size="s" value={p.room} onChange={(e) => onChange(photos.map((x) => (x.id === p.id ? { ...x, room: val(e) as Room } : x)))}>
                  {ROOMS.map(([r, l]) => (
                    <wa-option key={r} value={r}>
                      {l}
                    </wa-option>
                  ))}
                </wa-select>
                <wa-input label={`What it shows, photo ${i + 1}`} size="s" value={p.alt} maxlength={160} onInput={(e) => onChange(photos.map((x) => (x.id === p.id ? { ...x, alt: val(e) } : x)))}></wa-input>
                <wa-button
                  size="s"
                  appearance="plain"
                  variant="danger"
                  onClick={() => {
                    URL.revokeObjectURL(p.src)
                    onChange(photos.filter((x) => x.id !== p.id))
                  }}
                >
                  Remove<span className="sr-only"> photo {i + 1}</span>
                </wa-button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PriceFields({ price, onChange }: { price: Price; onChange: (p: Price) => void }) {
  const amount = "amount" in price ? price.amount : 0
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <wa-select
        label="Price shown as"
        value={price.kind}
        onChange={(e) => {
          const k = val(e) as Price["kind"]
          if (k === "auction") onChange({ kind: "auction", label: "Sat 6 Feb, 11am" })
          else if (k === "contact") onChange({ kind: "contact" })
          else if (k === "range") onChange({ kind: "range", amount: amount || 900000, to: Math.round((amount || 900000) * 1.08) })
          else onChange({ kind: k, amount: amount || 900000 })
        }}
      >
        <wa-option value="offers-over">Offers over</wa-option>
        <wa-option value="fixed">Fixed price</wa-option>
        <wa-option value="range">Price range</wa-option>
        <wa-option value="auction">Auction</wa-option>
        <wa-option value="contact">Contact the agent</wa-option>
      </wa-select>
      {(price.kind === "offers-over" || price.kind === "fixed" || price.kind === "range") && (
        <wa-input label={price.kind === "range" ? "From (AUD)" : "Amount (AUD)"} type="number" min={1} step={1000} value={String(price.amount)} onInput={(e) => onChange({ ...price, amount: num(e) || 1 })}></wa-input>
      )}
      {price.kind === "range" && <wa-input label="To (AUD)" type="number" min={1} step={1000} value={String(price.to)} onInput={(e) => onChange({ ...price, to: num(e) || 1 })}></wa-input>}
      {price.kind === "auction" && <wa-input label="Auction date and time" value={price.label} maxlength={60} onInput={(e) => onChange({ kind: "auction", label: val(e) })}></wa-input>}
    </div>
  )
}

export function ListingStep({ mode, listing, own, dispatch }: { mode: Mode; listing: Listing; own: Listing; dispatch: Dispatch<Action> }) {
  const set = (patch: Partial<Listing>) => dispatch({ type: "own", listing: { ...own, ...patch } })
  return (
    <div className="grid gap-5">
      <wa-radio-group label="Which listing" orientation="horizontal" value={mode} onChange={(e) => dispatch({ type: "mode", mode: val(e) as Mode })}>
        <wa-radio value="sample" appearance="button">
          Sample listing
        </wa-radio>
        <wa-radio value="own" appearance="button">
          Your own listing
        </wa-radio>
      </wa-radio-group>

      {mode === "sample" ? (
        <div className="card grid gap-3 p-4">
          <p className="eyebrow m-0">Sample listing · fictional</p>
          <h3 className="m-0 text-xl">
            {specsLine(listing)} in {listing.suburb} {listing.state}
          </h3>
          <p className="m-0 font-semibold">{priceLabel(listing.price)}</p>
          <ul className="m-0 grid gap-1 pl-5 text-sm">
            {listing.features.map((f) => (
              <li key={f.text}>{f.text}</li>
            ))}
          </ul>
          <p className="m-0 text-sm text-muted">
            {listing.brand.agency}, {listing.agent.name} and this home are made up for this demo. The {listing.photos.length} photos are real Pexels stock of a coastal home, credited on{" "}
            <Link href="/how-it-works#photos">How it works</Link>. Videos crop and pan photos; they never alter them.
          </p>
          <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5" aria-label="Sample photos">
            {listing.photos.map((p) => (
              <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails of local files */}
                <img src={p.thumb ?? p.src} alt={p.alt} width={120} height={80} loading="lazy" className="aspect-[3/2] w-full rounded-lg object-cover" />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="grid gap-5">
          <PhotoDrop photos={own.photos} onChange={(photos) => set({ photos })} />
          <fieldset className="card grid gap-3 p-4">
            <legend className="px-1 font-semibold">The home</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <wa-select label="Type" value={own.kind} onChange={(e) => set({ kind: val(e) as Listing["kind"] })}>
                <wa-option value="house">House</wa-option>
                <wa-option value="townhouse">Townhouse</wa-option>
                <wa-option value="apartment">Apartment</wa-option>
              </wa-select>
              <wa-input label="Suburb" value={own.suburb} maxlength={60} onInput={(e) => set({ suburb: val(e) })}></wa-input>
              <wa-input label="State" value={own.state} maxlength={10} onInput={(e) => set({ state: val(e) })}></wa-input>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <wa-input label="Bedrooms" type="number" min={0} max={30} value={String(own.beds)} onInput={(e) => set({ beds: num(e) })}></wa-input>
              <wa-input label="Bathrooms" type="number" min={0} max={30} value={String(own.baths)} onInput={(e) => set({ baths: num(e) })}></wa-input>
              <wa-input label="Car spaces" type="number" min={0} max={30} value={String(own.cars)} onInput={(e) => set({ cars: num(e) })}></wa-input>
              <wa-input label="Block (m²)" type="number" min={0} value={own.land ? String(own.land) : ""} onInput={(e) => set({ land: num(e) || undefined })}></wa-input>
            </div>
            <PriceFields price={own.price} onChange={(price) => set({ price })} />
            <wa-textarea
              label="Features, one per line"
              hint="Short facts, as they should appear on screen. Every number in the video must come from here or the fields above."
              rows={5}
              value={own.features.map((f) => f.text).join("\n")}
              onInput={(e) =>
                set({
                  features: val(e)
                    .split("\n")
                    .slice(0, 12)
                    .map((t) => ({ text: t.slice(0, 120) })),
                })
              }
            ></wa-textarea>
            <wa-input label="Inspection (optional)" placeholder="Sat 9 Jan, 10:00 to 10:30" value={own.inspection ?? ""} maxlength={60} onInput={(e) => set({ inspection: val(e) || undefined })}></wa-input>
          </fieldset>
          <fieldset className="card grid gap-3 p-4">
            <legend className="px-1 font-semibold">The agent</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <wa-input label="Agency" value={own.brand.agency} maxlength={60} onInput={(e) => dispatch({ type: "brand", patch: { agency: val(e) } })}></wa-input>
              <wa-input label="Agent's name" value={own.agent.name} maxlength={60} onInput={(e) => set({ agent: { ...own.agent, name: val(e) } })}></wa-input>
              <wa-input label="Phone" type="tel" value={own.agent.phone} maxlength={30} onInput={(e) => set({ agent: { ...own.agent, phone: val(e) } })}></wa-input>
              <wa-input label="Email" type="email" value={own.agent.email} maxlength={80} onInput={(e) => set({ agent: { ...own.agent, email: val(e) } })}></wa-input>
            </div>
          </fieldset>
        </div>
      )}
    </div>
  )
}
