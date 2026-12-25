import assert from "node:assert/strict"
import { test } from "node:test"
import { FIXTURE } from "@/engine/fixture"
import { totalSeconds } from "@/engine/script"
import { claudeScript, ClaudeError, tool, userPrompt, type MessagesClient } from "./claude"
import { limited, resetLimits } from "./guard"
import { ListingIn, ScriptIn } from "./listingio"

type Reply = { content: { type: string; name?: string; input?: unknown }[]; stop_reason: string | null; model?: string }
function fake(replies: Reply[]) {
  const calls: Record<string, unknown>[] = []
  const client: MessagesClient = {
    beta: {
      messages: {
        create: async (p) => {
          calls.push(p)
          const r = replies.shift()
          if (!r) throw new Error("no more replies")
          return r
        },
      },
    },
  }
  return { client, calls }
}

const toolUse = (scenes: { kind: string; photo_id: string; caption: string }[]): Reply => ({
  content: [{ type: "tool_use", name: "write_video_script", input: { scenes, note_for_reviewer: null } }],
  stop_reason: "tool_use",
  model: "claude-opus-5-5",
})

const GOOD = [
  { kind: "hook", photo_id: "ext", caption: "4-bed home in Testville, 900 m to the beach" },
  { kind: "feature", photo_id: "kit", caption: "Stone island bench and butler's pantry" },
  { kind: "feature", photo_id: "pool", caption: "Below-ground pool with glass fencing" },
  { kind: "feature", photo_id: "bed", caption: "Main suite with walk-in robe" },
  { kind: "feature", photo_id: "alf", caption: "Alfresco with ceiling fans" },
  { kind: "specs", photo_id: "liv", caption: "4 bed · 2 bath · 2 car · 612 m² block" },
  { kind: "price", photo_id: "ext", caption: "Offers over $1,150,000" },
  { kind: "inspect", photo_id: "alf", caption: "Inspect Sat 9 Jan, 10:00 to 10:30" },
]

test("Claude's script is timed by code, fitted to 30-45 s and checked", async () => {
  const { client, calls } = fake([toolUse(GOOD)])
  const r = await claudeScript(FIXTURE, { client })
  assert.equal(r.script.source, "claude")
  assert.equal(r.script.scenes.length, GOOD.length)
  const t = totalSeconds(r.script)
  assert.ok(t >= 30 && t <= 45, String(t))
  assert.deepEqual(r.flags.filter((f) => f.level === "error"), [])
  const p = calls[0]
  assert.equal(p.model, "claude-opus-5-5")
  assert.deepEqual(p.betas, ["server-side-fallback-2026-07-01"])
  assert.deepEqual(p.output_config, { effort: "low" })
  assert.equal(p.tool_choice, undefined, "Opus 5.5 rejects a forced tool_choice")
})

test("an invented figure from Claude is flagged, not hidden", async () => {
  const scenes = GOOD.map((s, i) => (i === 1 ? { ...s, caption: "Renovated in 2024 with a 5-star kitchen" } : s))
  const r = await claudeScript(FIXTURE, { client: fake([toolUse(scenes)]).client })
  const f = r.flags.find((x) => x.kind === "number-not-in-listing")
  assert.equal(f?.scene, 1)
  assert.equal(f?.level, "error")
})

test("no tool call gets one re-prompt; a refusal is an error", async () => {
  const { client, calls } = fake([{ content: [{ type: "text" }], stop_reason: "end_turn" }, toolUse(GOOD)])
  const r = await claudeScript(FIXTURE, { client })
  assert.equal(calls.length, 2)
  assert.equal(r.script.scenes.length, GOOD.length)
  await assert.rejects(claudeScript(FIXTURE, { client: fake([{ content: [], stop_reason: "refusal" }]).client }), ClaudeError)
  await assert.rejects(claudeScript(FIXTURE, { client: fake([{ content: [], stop_reason: "end_turn" }, { content: [], stop_reason: "end_turn" }]).client }), ClaudeError)
})

test("the tool only offers the listing's own photos and is strict", () => {
  const t = tool(FIXTURE)
  assert.equal(t.strict, true)
  assert.deepEqual(t.input_schema.properties.scenes.items.properties.photo_id.enum, FIXTURE.photos.map((p) => p.id))
  assert.match(userPrompt(FIXTURE), /Price: Offers over \$1,150,000/)
})

test("listing and script input are validated", () => {
  assert.ok(ListingIn.safeParse(FIXTURE).success)
  assert.ok(!ListingIn.safeParse({ ...FIXTURE, brand: { ...FIXTURE.brand, colour: "red" } }).success)
  assert.ok(!ListingIn.safeParse({ ...FIXTURE, photos: [] }).success)
  assert.ok(!ListingIn.safeParse({ ...FIXTURE, price: { kind: "offers-over", amount: -1 } }).success)
  assert.ok(!ScriptIn.safeParse({ scenes: [], endSeconds: 100, source: "template" }).success)
})

test("rate limits answer 429 with a retry-after in seconds", () => {
  resetLimits()
  const req = new Request("http://x/api", { headers: { "x-forwarded-for": "203.0.113.9" } })
  let res: Response | null = null
  for (let i = 0; i < 21; i++) res = limited(req, "claude")
  assert.equal(res?.status, 429)
  const s = Number(res?.headers.get("retry-after"))
  assert.ok(s > 86000 && s <= 86400, String(s))
  resetLimits()
})
