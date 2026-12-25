"use client"

import { useEffect, useState } from "react"
import type { Picture } from "@/engine/draw"
import type { Photo } from "@/engine/types"
import { loadPictures } from "@/render/assets"

/** Decoded photos keyed by photo id, kept across renders and reloaded only when the set of photos changes. */
const cache = new Map<string, Picture>()

export function usePictures(photos: Photo[]): { pictures: Map<string, Picture> | null; error: string | null } {
  const key = photos.map((p) => `${p.id}=${p.src}`).join("|")
  const [state, setState] = useState<{ key: string; pictures: Map<string, Picture> | null; error: string | null }>({ key: "", pictures: null, error: null })
  useEffect(() => {
    let live = true
    const missing = photos.filter((p) => !cache.has(p.src))
    loadPictures(missing)
      .then((loaded) => {
        for (const p of missing) {
          const pic = loaded.get(p.id)
          if (pic) cache.set(p.src, pic)
        }
        if (live) setState({ key, pictures: new Map(photos.flatMap((p) => (cache.has(p.src) ? [[p.id, cache.get(p.src)!] as const] : []))), error: null })
      })
      .catch((e: Error) => live && setState({ key, pictures: null, error: e.message }))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures the photo list.
  }, [key])
  return state.key === key ? { pictures: state.pictures, error: state.error } : { pictures: null, error: null }
}
