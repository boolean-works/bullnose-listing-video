"use client"

import type { Assets, Picture } from "@/engine/draw"
import type { Photo } from "@/engine/types"

/** Longest edge kept in memory. A 16:9 frame is 1920 wide and the pan zooms in up to 12%, so this keeps detail. */
const MAX_EDGE = 2400

/** Decodes every photo once, scaled down if huge, so drawing a frame is just a crop and a copy. */
export async function loadPictures(photos: Photo[], signal?: AbortSignal): Promise<Map<string, Picture>> {
  const out = new Map<string, Picture>()
  await Promise.all(
    photos.map(async (p) => {
      out.set(p.id, await decode(await download(p, signal)))
    }),
  )
  return out
}

/** Fetches a photo, trying once more if the connection drops: phones on patchy data lose requests. */
async function download(p: Photo, signal?: AbortSignal): Promise<Blob> {
  const name = p.alt || p.id
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(p.src, { signal })
      if (!res.ok) throw new Error(`Couldn't load the photo “${name}” (the server answered ${res.status}).`)
      return await res.blob()
    } catch (e) {
      if (signal?.aborted) throw e
      if (e instanceof TypeError && attempt < 2) continue
      if (e instanceof TypeError) throw new Error(`Couldn't download the photo “${name}”. Check the connection and try again.`)
      throw e
    }
  }
}

async function decode(blob: Blob): Promise<Picture> {
  const full = await createImageBitmap(blob)
  const scale = Math.min(1, MAX_EDGE / Math.max(full.width, full.height))
  if (scale === 1) return { source: full, w: full.width, h: full.height }
  const w = Math.round(full.width * scale)
  const h = Math.round(full.height * scale)
  const small = await createImageBitmap(full, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }).catch(() => null)
  if (!small) return { source: full, w: full.width, h: full.height }
  full.close()
  return { source: small, w, h }
}

/** Waits until both typefaces can be drawn on a canvas; otherwise the first frames use a fallback font. */
export async function loadFonts(fonts: Assets["fonts"]): Promise<void> {
  await Promise.all([document.fonts.load(`800 64px ${fonts.display}`), document.fonts.load(`700 32px ${fonts.body}`), document.fonts.load(`500 32px ${fonts.body}`)])
}
