import { z } from "zod"
import type { Listing } from "@/engine/types"

const ROOMS = ["exterior", "living", "kitchen", "dining", "bedroom", "bathroom", "outdoor", "pool", "area", "other"] as const
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/)
const money = z.number().int().positive().max(100_000_000)

/** A listing as the browser sends it. Photos stay in the browser: only their ids, rooms and descriptions come here. */
export const ListingIn = z.object({
  id: z.string().min(1).max(60),
  kind: z.enum(["house", "apartment", "townhouse"]),
  suburb: z.string().trim().min(1).max(60),
  state: z.string().trim().min(1).max(10),
  price: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("offers-over"), amount: money }),
    z.object({ kind: z.literal("fixed"), amount: money }),
    z.object({ kind: z.literal("range"), amount: money, to: money }),
    z.object({ kind: z.literal("auction"), label: z.string().trim().min(1).max(60) }),
    z.object({ kind: z.literal("contact") }),
  ]),
  beds: z.number().int().min(0).max(30),
  baths: z.number().int().min(0).max(30),
  cars: z.number().int().min(0).max(30),
  land: z.number().int().positive().max(10_000_000).optional(),
  features: z.array(z.object({ text: z.string().trim().max(120), room: z.enum(ROOMS).optional() })).max(12),
  photos: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        src: z.string().max(400),
        preview: z.string().max(400).optional(),
        thumb: z.string().max(400).optional(),
        room: z.enum(ROOMS),
        alt: z.string().trim().max(160),
        width: z.number().int().positive().max(20_000),
        height: z.number().int().positive().max(20_000),
        focus: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }),
      }),
    )
    .min(1)
    .max(15),
  agent: z.object({ name: z.string().trim().min(1).max(60), phone: z.string().trim().max(30), email: z.string().trim().max(80) }),
  brand: z.object({ agency: z.string().trim().min(1).max(60), colour: hex, onColour: hex, accent: hex }),
  inspection: z.string().trim().max(60).optional(),
  sample: z.boolean().optional(),
}) satisfies z.ZodType<Listing>

export const ScriptIn = z.object({
  scenes: z
    .array(z.object({ kind: z.enum(["hook", "feature", "photo", "specs", "price", "inspect"]), photoId: z.string().max(40), caption: z.string().max(300), seconds: z.number().min(0.5).max(20) }))
    .max(20),
  endSeconds: z.number().min(1).max(12),
  source: z.enum(["template", "claude"]),
})
