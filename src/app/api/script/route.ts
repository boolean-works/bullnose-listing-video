import { z } from "zod"
import { checkScript } from "@/engine/checks"
import { templateScript } from "@/engine/script"
import { claudeEnabled, claudeModel, claudeScript, ClaudeError } from "@/lib/claude"
import { json, limited, readBody } from "@/lib/guard"
import { ListingIn, ScriptIn } from "@/lib/listingio"

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("write"), writer: z.enum(["template", "claude"]), listing: ListingIn }),
  z.object({ action: z.literal("check"), listing: ListingIn, script: ScriptIn }),
])

/**
 * POST /api/script
 * - write: a script from the template (no AI) or from Claude when ANTHROPIC_API_KEY is set. If Claude is off or fails,
 *   the template script comes back with a notice saying so. Either way it is checked, and a person approves it.
 * - check: runs the checks on an edited script, the same ones the browser runs.
 * Photos never come here: only their ids, rooms and descriptions.
 */
export async function POST(req: Request) {
  const raw = await readBody(req, 64_000)
  if (raw instanceof Response) return raw
  let body: z.infer<typeof Body>
  try {
    body = Body.parse(JSON.parse(raw))
  } catch {
    return json({ error: "That request isn't a listing this tool understands." }, 400)
  }
  if (body.action === "check") {
    const stop = limited(req, "check")
    if (stop) return stop
    return json({ flags: checkScript(body.script, body.listing) })
  }
  const stop = limited(req, "script")
  if (stop) return stop
  const l = body.listing
  if (body.writer === "claude") {
    if (!claudeEnabled()) {
      const script = templateScript(l)
      return json({ script, flags: checkScript(script, l), notice: "The AI writer is off on this demo (no API key), so this is the template script, written from the listing's facts by code." })
    }
    const stopAi = limited(req, "claude")
    if (stopAi) return stopAi
    try {
      const r = await claudeScript(l)
      return json({ script: r.script, flags: r.flags, model: r.model, note: r.note })
    } catch (e) {
      const script = templateScript(l)
      const why = e instanceof ClaudeError ? e.message : "The AI writer didn't answer."
      return json({ script, flags: checkScript(script, l), notice: `${why} Here is the template script instead.`, model: claudeModel() })
    }
  }
  const script = templateScript(l)
  return json({ script, flags: checkScript(script, l) })
}
