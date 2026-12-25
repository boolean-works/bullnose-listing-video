# Bullnose

**A property listing in, a ready-to-post vertical video out, rendered in the browser.**

Bullnose turns a real estate listing into a 30 to 45 second MP4 at 1080 × 1920 for Reels, TikTok and YouTube Shorts, plus 1:1 and 16:9 versions for feeds and websites. Each video has burned-in captions, the agency's colours and an end card with the price, inspection time and agent.

- **The script comes from the listing's own facts.** A template writes it with no AI, or Claude does when an API key is set.
- **Every caption is checked against the listing.** Invented numbers, price wording that differs from the advertised price, guarantees and investment claims are blocked. Superlatives and pressure phrases are flagged. NSW price rules apply to NSW listings.
- **A named person approves the script before anything is rendered.** Any edit afterwards withdraws the approval.
- **Rendering happens on the device.** The browser's own H.264 encoder (WebCodecs) does the work, with Mediabunny writing the MP4. Browsers without it fall back to ffmpeg.wasm. Photos and videos never leave the browser.

It's built for Australian real estate agencies and the people who market their listings: an agent or marketing coordinator who wants a short video for every listing without editing software.

**Live demo:** https://bullnose-listing-video.vercel.app (a fictional Perth agency and listing; no account or AI key needed)

![Bullnose: the script step with a live preview, and the finished vertical video](screenshots/cover.png)

## What it does

### The studio (`/studio`)

1. **Listing.** Use the sample, or drop in up to 15 photos (JPEG, PNG or WebP, 25 MB each) and enter the facts:
   - suburb, state and type
   - beds, baths, car spaces and block size
   - the price exactly as advertised (offers over, fixed, range, auction or contact the agent)
   - features (one per line) and the inspection time
   - agency and agent details

   Your photos stay in the browser as local files.
2. **Script.** A hook, up to five features over their matching room photos, filler shots if needed, the specs, the price and the inspection.
   - Timing comes from reading speed (1.2 s plus 2.5 words a second, 3 to 6.5 s a scene), then is fitted to 30 to 45 seconds with a 4 second end card.
   - Every caption, photo and duration can be edited, and scenes can be added, moved and removed.
   - The checks run on every keystroke.
3. **Look.** Brand colour and accent colour. Text on the brand colour is black or white, whichever reaches 4.5:1 or better.
4. **Video.** Pick any of the three formats and make them.
   - Each comes with a preview player, its size and render time, and a download link.
   - You can force the ffmpeg.wasm fallback to compare.

A live preview runs the same drawing code at half size, with play, scrub and a format switch.

### What the sample run shows

`pnpm sample-run` drives the studio in headless Google Chrome on a MacBook Air (Apple M4), checks every file with ffprobe and writes `src/content/sample-run.json`. The site's numbers come from that file. Measured 25 Dec 2026:

| Format | Encoder | Time | File | ffprobe |
|---|---|---|---|---|
| 9:16, 1080 × 1920 | WebCodecs + Mediabunny | 5.5 s | 29.9 MB | H.264 High, 1194 frames, 39.8 s |
| 1:1, 1080 × 1080 | WebCodecs + Mediabunny | 3.4 s | 22.5 MB | H.264 High, 1194 frames, 39.8 s |
| 16:9, 1920 × 1080 | WebCodecs + Mediabunny | 5.3 s | 29.9 MB | H.264 High, 1194 frames, 39.8 s |
| 9:16, 1080 × 1920 | ffmpeg.wasm (libx264) | 116.3 s, incl. 43.0 s encoder download | 24.0 MB | H.264 High, 1194 frames, 39.8 s, yuv420p |

The sample script has 9 scenes (39.8 s with the end card), and every caption passes the checks.

### What works where (recorded, not assumed)

`scripts/engines.mts` makes the vertical sample video in each Playwright browser and checks it with ffprobe (25 Dec 2026, same Mac):

| Browser | Result |
|---|---|
| Google Chrome 159 (macOS) | WebCodecs, H.264 High: all formats (see above) |
| Chrome for Testing 161 (Playwright) | WebCodecs, H.264 High: 11.8 s, 1194 frames |
| Playwright WebKit 27.2 | WebCodecs, H.264 Constrained Baseline: 5.6 s, 1194 frames |
| Playwright Firefox | Didn't start on this Mac ("Could not find profile folder"), so not measured |
| Safari 16.4+ | Documented: WebCodecs video encoding shipped in 16.4 |
| Firefox 130+ desktop | Documented: WebCodecs shipped in 130 |
| Firefox for Android | Documented: no WebCodecs yet, so the ffmpeg.wasm fallback runs |
| Chrome on Android | Documented: no software H.264 encoder on 32-bit ARM builds, so those phones depend on the hardware encoder or the fallback |

Two problems were found while measuring, and both are fixed:

- **Blank captions in WebKit.** Drawing text at zero opacity (the first frame of a fade) made WebKit draw that font and size blank from then on, so videos had empty caption boxes. The renderer now never draws invisible text, and a unit test enforces it.
- **Full-range colour from the fallback.** ffmpeg.wasm output was flagged full colour range (`yuvj420p`). It now converts to TV range (`yuv420p`).

Chrome for Testing and WebKit still flag their WebCodecs files as full range. Decoded frames match Chrome 159's to within ordinary encoding noise (mean difference about 1.6 levels out of 255).

Not tested on a real phone.

## How it's built

- **Next.js 16** (App Router), TypeScript strict, Tailwind CSS v4, pnpm.
- **Web Awesome 3.16** (free components) for the UI: tab group, inputs, selects, colour pickers, checkboxes, callouts.
  - Imported per component.
  - The theme CSS is imported from JavaScript, because Tailwind's `@import` can't resolve its nested imports.
- **Engine** (`src/engine/`, pure TypeScript, no DOM):
  - `script.ts`: template script and timing
  - `checks.ts`: the caption checks
  - `timeline.ts`: frames and cross-fades
  - `layout.ts`: sizes, safe zones, text wrapping, cover crop, pan and zoom
  - `draw.ts`: draws a frame on any 2D canvas context
  - `colour.ts`: contrast
- **Renderers** (`src/render/`):
  - `webcodecs.ts` draws each frame on a canvas and feeds Mediabunny's `CanvasSource` (H.264, variable bitrate: 6 Mbps vertical and wide, 4.5 Mbps square). It writes a fast-start MP4 in memory.
  - `ffmpeg.ts` loads `@ffmpeg/core` 0.13.0 from jsDelivr only when needed. It writes JPEG frames 150 at a time, encodes each chunk with libx264 (superfast, CRF 23, TV range) and joins the chunks without re-encoding.
- **Server:** two routes. `/api/script` writes or checks a script; `/api/status` reports whether Claude is on. Photos never reach the server, only their ids, rooms and descriptions.

## Run it locally

```bash
pnpm install
pnpm dev                 # http://localhost:3000
pnpm build && pnpm start
pnpm exec next start -p 3997 &
pnpm sample-run          # re-measure; writes src/content/sample-run.json and public/sample/
pnpm exec tsx scripts/engines.mts   # per-browser results; writes src/content/engines-run.json
```

Node 20+, pnpm 12, and `ffmpeg`/`ffprobe` on the PATH for the measuring scripts and tests. The demo itself needs no environment variables.

## Environment variables

| Variable | What it turns on |
|---|---|
| `ANTHROPIC_API_KEY` | The Claude script writer. Without it, the template writes every script and the page says the AI writer is off. |
| `BULLNOSE_MODEL` | Claude model (default `claude-opus-5-5`). |

`GET /api/status` reports `{ claude, model }`, never the key.

## API

`POST /api/script`, JSON, up to 64 KB:

- `{ "action": "write", "writer": "template" | "claude", "listing": … }` returns `{ script, flags }`.
  - If Claude is off or fails, the template script comes back with a `notice` saying so.
- `{ "action": "check", "listing": …, "script": … }` returns `{ flags }`.

Limits, in memory per server instance and per IP: 120 scripts an hour, 600 checks an hour, 20 Claude scripts a day. Over the limit returns 429 with `Retry-After` in seconds. Bad input returns 400; oversized bodies return 413.

## Adapters

| Adapter | Status | What it needs |
|---|---|---|
| Template script writer | **Working**, used by the demo | Nothing |
| Claude script writer | **Unverified.** Tested against a stubbed client, never with a live key | `ANTHROPIC_API_KEY` |
| WebCodecs + Mediabunny renderer | **Working**, measured in Chrome, Chrome for Testing and Playwright WebKit | A browser with WebCodecs H.264 |
| ffmpeg.wasm renderer | **Working**, measured in Chrome | Network access to jsDelivr (35 MB download) |

Claude details:

- Called with a strict `write_video_script` tool whose `photo_id` enum is the listing's own photos.
- Effort `low`, with server-side fallback (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`).
- No forced `tool_choice`. It re-prompts once if no tool call comes back. A refusal falls back to the template.
- Its output goes through the same checks and the same human approval.

## Guardrails

- **Facts only.** Every number in a caption must appear in the listing. Guarantees and capital growth, yield or return claims block approval. Superlatives and pressure wording are flagged. (Australian Consumer Law ss 18 and 30.)
- **Price as advertised.** A dollar figure that isn't the listing's own price wording blocks approval. So does any price on an auction or contact-the-agent listing. NSW listings can't use "offers over" or a range wider than 10% (NSW underquoting guidance).
- **Human approval.** Nothing renders until a named person approves. Edits withdraw approval.
- **Photos are never altered.** Crop, pan and zoom only. No staging, sky swaps or object removal. This is stated in the studio.
- **Sample honesty.**
  - The agency, agent and home are fictional, and the end card says so.
  - The photos are real Pexels stock of a coastal home whose location isn't given. Each is credited with its photographer and photo page, checked 24 Dec 2026.
  - The Pexels licence doesn't require credit; it's given anyway.
- **Safe zones.** In the vertical video, captions and end card details stay inside Meta's published safe zone (14% top, 35% bottom, 6% each side).
- **No music.** Videos are silent, so no track's licence has to cover property advertising on every platform.
- **Nothing uploaded.** Photos are drawn and encoded on the device.
- **Rate limits** on every API route. No secrets in the repo; gitleaks runs before every push.

## Limits

- No sound, voice-over or music library.
- No posting to social accounts: you download the MP4.
- Not tested on a real phone. Phones that can't encode H.264 in the browser download a 35 MB fallback encoder, and it is slow: 116 s for the sample on a fast Mac.
- Videos are held in memory while they're made. A 45 second vertical video is about 34 MB.
- The checks catch common misleading claims, not every possible one, and they aren't legal advice.
- The Firefox build in Playwright didn't start on this machine, so Firefox support is documented, not measured.

## Licences

| Component | Licence | Notes |
|---|---|---|
| Mediabunny 1.66.8 | MPL-2.0 | Used unmodified |
| `@ffmpeg/ffmpeg`, `@ffmpeg/util` 0.13.0 | MIT | |
| `@ffmpeg/core` 0.13.0, with libx264 | GPL-2.0-or-later | Loaded unmodified from jsDelivr at run time, not bundled. Source: https://github.com/ffmpegwasm/ffmpeg.wasm |
| Web Awesome 3.16.0 | MIT | Free components only |
| Epilogue, Public Sans, Red Hat Mono | SIL OFL | Typefaces |
| Remotion | Not used | Free licence covers companies with up to 3 employees: https://www.remotion.dev/docs/license/pricing |

H.264 is patent-encumbered. The fast path uses the encoder the browser or operating system already ships. Whether a given use needs a patent licence is a question for your own adviser.

## Sources

Every rule, spec and licence relied on is listed, with the date read, in `src/content/sources.ts` and on `/how-it-works#sources`:

- Australian Consumer Law (WA)
- Consumer Protection WA
- the WA agents' Code of Conduct
- the WA Commissioner's note on AI listing images
- NSW underquoting guidance
- the Pexels licence and terms
- Meta, TikTok, YouTube and LinkedIn video specs
- WebKit, MDN, Bugzilla and Chromium notes on WebCodecs
- the Mediabunny, ffmpeg.wasm, Web Awesome and Remotion licences

## Sample data

Ashdown & Pell Property, agent Imogen Varley and the City Beach WA listing are fictional. The names were checked against ABN Lookup and the web on 24 Dec 2026.

- **Phone:** 0491 576 398, from ACMA's range reserved for fiction.
- **Email:** `example.com`.
- **Price and facts:** invented, chosen to fit the photos.

The demo is the product's own site, so it is indexed. There is no separate sample business website.

## Testing

```bash
pnpm test:unit                 # node:test via tsx
pnpm build && pnpm test:e2e    # Playwright, desktop 1440 and Pixel 7 at 360px
BASE_URL=https://bullnose-listing-video.vercel.app pnpm test:e2e
```

- **Unit:** 30 tests.
  - Engine: price labels, room matching, template script and photo reuse, 30 to 45 second fitting, reading time, every check (numbers, price wording, NSW rules, promises, empty, missing photo, long captions, duration), timeline and cross-fades.
  - Layout: safe zone, wrapping, cover crop.
  - Drawing: every scene and the end card in all formats; canvas state reset between frames; no text drawn at zero opacity.
  - End card: fits with no overlaps.
  - Colour contrast; the state reducer (approval rules, edits withdraw approval, brand per listing, photo removal).
  - The Claude adapter with a fake client; API validation and rate limits.
- **Playwright:**
  - Pages, 404, robots, sitemap and icon; 44 px targets.
  - axe (WCAG 2.2 AA) on every page and on the blocked-caption, own-listing, look and finished-video states.
  - The API.
  - The full studio flow: blocked caption, fix, approve, render, then ffprobe on the download (codec, size, 30 to 45 s, frame count). Approval withdrawn on edit.
  - Own-photo upload to a square MP4.
  - The forced ffmpeg.wasm fallback.
  - Local: 41 passed, 7 skipped (the API, upload and fallback tests run on desktop only).
  - Live (https://bullnose-listing-video.vercel.app, 25 Dec 2026): first full run 41 passed, 7 skipped. Second full run 40 passed, 7 skipped, 1 failed: a mobile test timed out waiting 60 s for the UI kit's script while four workers were downloading photos and rendering at once. That test then passed 6 of 6 on its own.
  - Earlier live runs, before the retry fix, showed the same load problem as a raw "Failed to fetch" when a photo request dropped. Photo downloads now retry once and then show a plain-English error.
- **Lighthouse (mobile, live, 25 Dec 2026):** performance / accessibility / best practices / SEO.

  | Page | Scores |
  |---|---|
  | Home | 100 / 100 / 100 / 100 (LCP 0.9 s) |
  | Studio | 97 / 100 / 100 / 100 (LCP 1.1 s, TBT 190 ms) |
  | How it works | 100 / 100 / 100 / 100 (LCP 1.1 s) |

  The studio scores lowest because it ships Web Awesome's components and Mediabunny with the page. ffmpeg.wasm loads only when the fallback runs.
