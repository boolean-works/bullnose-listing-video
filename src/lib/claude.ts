import Anthropic from "@anthropic-ai/sdk"
import { z } from "zod"
import { checkScript, type Flag } from "@/engine/checks"
import { priceLabel, specsLine } from "@/engine/format"
import { END_SECONDS, fitDuration, MAX_SCENES, secondsFor } from "@/engine/script"
import type { Listing, Scene, Script } from "@/engine/types"

/**
 * The Claude script writer. Off unless ANTHROPIC_API_KEY is set; the model comes from BULLNOSE_MODEL (default
 * claude-opus-5-5), at low effort, with the API's server-side fallback.
 *
 * Opus 5.5 rejects a forced tool_choice, so the prompt asks for the tool, `strict: true` guarantees the shape, and a
 * reply without a tool call gets one re-prompt. Claude writes the captions and picks the photos; timing is worked out
 * by code. The script then goes through the same checks as the template script, and a person approves it before
 * anything is rendered.
 */
export const DEFAULT_MODEL = "claude-opus-5-5"
export const claudeEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY)
export const claudeModel = () => process.env.BULLNOSE_MODEL || DEFAULT_MODEL

const KINDS = ["hook", "feature", "photo", "specs", "price", "inspect"] as const

export function tool(l: Listing) {
  return {
    name: "write_video_script",
    description: "Record the caption script for a listing video. A person reviews and approves it before it is rendered.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        scenes: {
          type: "array",
          description: `Between 6 and ${MAX_SCENES - 2} scenes, in order.`,
          items: {
            type: "object",
            properties: {
              kind: { type: "string", enum: [...KINDS] },
              photo_id: { type: "string", enum: l.photos.map((p) => p.id), description: "The photo shown behind this caption." },
              caption: { type: "string", description: "At most 70 characters, plain words, no emoji or hashtags." },
            },
            required: ["kind", "photo_id", "caption"],
            additionalProperties: false,
          },
        },
        note_for_reviewer: { type: ["string", "null"], description: "Anything the agent should check before approving." },
      },
      required: ["scenes", "note_for_reviewer"],
      additionalProperties: false,
    },
  } as const
}

const Out = z.object({
  scenes: z.array(z.object({ kind: z.enum(KINDS), photo_id: z.string().max(80), caption: z.string().max(300) })).min(1).max(MAX_SCENES),
  note_for_reviewer: z.string().max(600).nullable(),
})

export function systemPrompt(l: Listing): string {
  return [
    `You write the on-screen captions for a short vertical video of a property for sale, for ${l.brand.agency}, a real-estate agency in Western Australia.`,
    "The video is silent: the captions carry it. It runs 30 to 45 seconds, each caption on screen for 3 to 6 seconds.",
    "Rules:",
    "- Start with a hook scene on the street-front photo that says what and where (beds, type, suburb).",
    "- Then the strongest features, each on the photo of its room. Then the specs, the price and, if given, the inspection time.",
    `- Show the price exactly as "${priceLabel(l.price)}", in a price scene, and nowhere else.`,
    "- Use only the facts given. Every number must come from them. Don't invent rooms, sizes, distances, views, renovations, schools or awards.",
    "- No guarantees, investment or rental-return claims, superlatives (best, cheapest) or pressure (won't last, must sell). Under the Australian Consumer Law, property ads must not mislead.",
    "- Australian English, sentence case, no exclamation marks, no emoji, no hashtags. At most 70 characters a caption.",
    "Record the script with the write_video_script tool. The agent reviews it before the video is made.",
  ].join("\n")
}

export function userPrompt(l: Listing): string {
  return [
    `Type: ${l.kind}. Suburb: ${l.suburb} ${l.state}.`,
    `Specs: ${specsLine(l)}.`,
    `Price: ${priceLabel(l.price)}.`,
    l.inspection ? `Inspection: ${l.inspection}.` : "No inspection time given.",
    "Features:",
    ...l.features.map((f) => `- ${f.text}`),
    "Photos (id: room, description):",
    ...l.photos.map((p) => `- ${p.id}: ${p.room}, ${p.alt}`),
  ].join("\n")
}

type Block = { type: string; name?: string; input?: unknown }
export interface MessagesClient {
  beta: { messages: { create(params: Record<string, unknown>): Promise<{ model?: string; content: Block[]; stop_reason: string | null }> } }
}

export class ClaudeError extends Error {}

export async function claudeScript(l: Listing, opts: { client?: MessagesClient; model?: string } = {}): Promise<{ script: Script; flags: Flag[]; model: string; note: string | null }> {
  const client: MessagesClient = opts.client ?? (new Anthropic({ timeout: 30_000, maxRetries: 1 }) as unknown as MessagesClient)
  const model = opts.model ?? claudeModel()
  const t = tool(l)
  let messages: Record<string, unknown>[] = [{ role: "user", content: userPrompt(l) }]
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await client.beta.messages.create({
      model,
      max_tokens: 1500,
      system: systemPrompt(l),
      tools: [t],
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages,
    })
    if (res.stop_reason === "refusal") throw new ClaudeError("Claude declined to write this script.")
    const use = res.content.find((b) => b.type === "tool_use" && b.name === t.name)
    if (use) {
      const out = Out.parse(use.input)
      const ids = new Set(l.photos.map((p) => p.id))
      const scenes: Scene[] = out.scenes.map((s) => ({
        kind: s.kind,
        photoId: ids.has(s.photo_id) ? s.photo_id : l.photos[0].id,
        caption: s.caption.trim(),
        seconds: secondsFor(s.caption.trim()),
      }))
      const script = fitDuration({ scenes, endSeconds: END_SECONDS, source: "claude" })
      return { script, flags: checkScript(script, l), model: res.model ?? model, note: out.note_for_reviewer }
    }
    messages = [...messages, { role: "assistant", content: res.content }, { role: "user", content: "Please record the script with the write_video_script tool." }]
  }
  throw new ClaudeError("Claude didn't return a script.")
}
