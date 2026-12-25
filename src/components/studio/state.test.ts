import assert from "node:assert/strict"
import { test } from "node:test"
import { SAMPLE } from "@/content/sample"
import { current, flagsFor, initial, reducer } from "./state"

test("approval needs a name and no blocking problems, and any edit withdraws it", () => {
  let s = initial(SAMPLE)
  assert.equal(s.approved, null)
  s = reducer(s, { type: "approve" })
  assert.equal(s.approved, null, "no name yet")
  s = reducer(s, { type: "approver", name: "Imogen" })
  s = reducer(s, { type: "scene", index: 1, patch: { caption: "Guaranteed capital growth" } })
  s = reducer(s, { type: "approve" })
  assert.equal(s.approved, null, "blocking problems")
  s = reducer(s, { type: "scene", index: 1, patch: { caption: "Ocean views from the living room" } })
  assert.deepEqual(flagsFor(s).filter((f) => f.level === "error"), [])
  s = reducer(s, { type: "approve" })
  assert.equal(s.approved?.by, "Imogen")
  for (const a of [
    { type: "scene", index: 0, patch: { seconds: 5 } },
    { type: "move", index: 1, by: 1 },
    { type: "remove", index: 2 },
    { type: "add" },
    { type: "brand", patch: { accent: "#9fd3c7" } },
  ] as const) {
    const after = reducer(s, a)
    assert.equal(after.approved, null, a.type)
  }
  assert.equal(reducer(s, { type: "preview", aspect: "1:1" }).approved?.by, "Imogen", "changing the preview format isn't an edit")
})

test("brand colour picks readable text and stays with its listing", () => {
  let s = initial(SAMPLE)
  s = reducer(s, { type: "brand", patch: { colour: "#f2c14e" } })
  assert.equal(current(s).brand.onColour, "#000000")
  s = reducer(s, { type: "mode", mode: "own" })
  assert.equal(current(s).brand.colour, SAMPLE.brand.colour)
  s = reducer(s, { type: "mode", mode: "sample" })
  assert.equal(current(s).brand.colour, "#f2c14e")
})

test("removing a photo moves its scenes to the first photo", () => {
  let s = reducer(initial(SAMPLE), { type: "mode", mode: "own" })
  const photos = SAMPLE.photos.slice(0, 3).map((p) => ({ ...p, id: `own-${p.id}` }))
  s = reducer(s, { type: "own", listing: { ...s.own, photos } })
  s = reducer(s, { type: "script", script: { scenes: [{ kind: "photo", photoId: photos[2].id, caption: "Kitchen", seconds: 4 }], endSeconds: 4, source: "template" }, info: { writer: "template" } })
  s = reducer(s, { type: "own", listing: { ...s.own, photos: photos.slice(0, 2) } })
  assert.equal(s.script.scenes[0].photoId, photos[0].id)
})
