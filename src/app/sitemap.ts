import type { MetadataRoute } from "next"
import { SITE } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/studio", "/how-it-works"].map((p) => ({ url: `${SITE}${p}`, changeFrequency: "monthly", priority: p === "" ? 1 : 0.8 }))
}
