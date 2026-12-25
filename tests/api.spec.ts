import { expect, test } from "@playwright/test"
import { SAMPLE } from "../src/content/sample"

test.describe.configure({ mode: "serial" })
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "API tests run once"))

test("status says whether the AI writer is on, and is never cached", async ({ request }) => {
  const res = await request.get("/api/status")
  expect(res.status()).toBe(200)
  expect(res.headers()["cache-control"]).toContain("no-store")
  const body = await res.json()
  expect(typeof body.claude).toBe("boolean")
  if (!body.claude) expect(body.model).toBeNull()
})

test("template script for the sample: 30 to 45 seconds, no problems", async ({ request }) => {
  const res = await request.post("/api/script", { data: { action: "write", writer: "template", listing: SAMPLE } })
  expect(res.status()).toBe(200)
  const { script, flags } = await res.json()
  expect(script.source).toBe("template")
  const total = script.scenes.reduce((t: number, s: { seconds: number }) => t + s.seconds, 0) + script.endSeconds
  expect(total).toBeGreaterThanOrEqual(30)
  expect(total).toBeLessThanOrEqual(45)
  expect(flags).toEqual([])
})

test("asking for Claude without a key returns the template and says so", async ({ request }) => {
  const status = await (await request.get("/api/status")).json()
  test.skip(status.claude, "Claude is switched on here")
  const { script, notice } = await (await request.post("/api/script", { data: { action: "write", writer: "claude", listing: SAMPLE } })).json()
  expect(script.source).toBe("template")
  expect(notice).toContain("AI writer is off")
})

test("check flags an invented number and a promise", async ({ request }) => {
  const script = { scenes: [{ kind: "hook", photoId: "pool-side", caption: "5-bed home with guaranteed capital growth", seconds: 5 }], endSeconds: 4, source: "template" }
  const { flags } = await (await request.post("/api/script", { data: { action: "check", listing: SAMPLE, script } })).json()
  const kinds = flags.map((f: { kind: string }) => f.kind)
  expect(kinds).toContain("number-not-in-listing")
  expect(kinds).toContain("promise")
})

test("bad requests: 400 for nonsense, 413 for oversized bodies", async ({ request }) => {
  expect((await request.post("/api/script", { data: { action: "write", writer: "template", listing: { suburb: "x" } } })).status()).toBe(400)
  expect((await request.post("/api/script", { headers: { "content-type": "application/json" }, data: "{not json" })).status()).toBe(400)
  expect((await request.post("/api/script", { headers: { "content-type": "application/json" }, data: JSON.stringify({ pad: "x".repeat(70_000) }) })).status()).toBe(413)
})
