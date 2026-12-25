import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"
import { RenderTable } from "@/components/render-table"
import { dateLabel, ENGINE_RUN, mb, SAMPLE_RUN, secs } from "@/content/runs"
import { PHOTOS } from "@/content/sample"
import { source, SOURCES } from "@/content/sources"
import { CHECKED } from "@/lib/site"

export const metadata: Metadata = {
  title: "How it works",
  description: "How Bullnose turns a listing into MP4s in the browser: the encoders and measured render times, what works in which browser, the caption checks, the script writer, photo credits, licences and sources.",
}

function Cite({ id, children }: { id: string; children?: ReactNode }) {
  const s = source(id)
  return (
    <a href={s.url} rel="noopener">
      {children ?? s.title}
    </a>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="stack grid scroll-mt-6 gap-4 border-t border-line pt-10">
      <h2 id={`${id}-h`} className="m-0 text-2xl sm:text-3xl">
        {title}
      </h2>
      {children}
    </section>
  )
}

const ffmpegRun = SAMPLE_RUN.renders.find((r) => r.engine === "ffmpeg")
const chromeRun = SAMPLE_RUN.renders.find((r) => r.engine === "webcodecs" && r.aspect === "9:16")!

const CHECKS = [
  { what: "A number in a caption that isn't in the listing (beds, baths, cars, land, price, or a figure from a feature or the inspection time)", level: "Blocks", why: "acl" },
  { what: "A dollar figure that isn't the listing's own price wording, or any price when the listing says auction or contact the agent", level: "Blocks", why: "wa-selling" },
  { what: "“Offers over”, or a price range wider than 10%, on a NSW listing", level: "Blocks", why: "nsw" },
  { what: "Guarantees, and claims about capital growth, rental yield or returns", level: "Blocks", why: "acl" },
  { what: "Superlatives (best, cheapest, number one) and pressure wording (won't last, must sell, hurry)", level: "Warns", why: "wa-code" },
  { what: "A caption over 110 characters (blocks) or over 70 (warns), or too much to read in the time on screen", level: "Blocks / warns", why: "meta-reels" },
  { what: "A video shorter than 30 seconds or longer than 45, an empty caption, or a scene pointing at a missing photo", level: "Blocks", why: null },
]

export default function HowItWorks() {
  return (
    <div className="wrap stack grid gap-10 py-10">
      <header className="grid max-w-3xl gap-3">
        <p className="eyebrow m-0">How it works</p>
        <h1 className="m-0 text-4xl sm:text-5xl">From listing to MP4, inside the browser</h1>
        <p className="m-0 text-lg text-muted">What runs where, what was measured, what each check is based on, and every licence and source. Rules and specs were read on {CHECKED}.</p>
        <nav aria-label="On this page" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {[
            ["pipeline", "Pipeline"],
            ["measured", "Render times"],
            ["browsers", "Browsers"],
            ["checks", "Checks"],
            ["script", "Script writer"],
            ["formats", "Formats"],
            ["photos", "Photo credits"],
            ["sound", "Sound"],
            ["licences", "Licences"],
            ["sources", "Sources"],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center">
              {label}
            </a>
          ))}
        </nav>
      </header>

      <Section id="pipeline" title="The pipeline">
        <ol className="m-0 grid max-w-3xl gap-2 pl-5">
          <li><strong>Listing.</strong> The sample, or your own photos and facts. Your photos stay in the browser as local files.</li>
          <li><strong>Script.</strong> 30 to 45 seconds: a hook, up to five features, the specs, the price exactly as entered, and the inspection time, then a 4 second end card. Written by the template or, when switched on, by Claude.</li>
          <li><strong>Checks and approval.</strong> Every caption is checked against the listing. Nothing can be made until the blocking problems are fixed and a named person approves.</li>
          <li><strong>Frames.</strong> Each frame is drawn on a canvas: the photo with a slow pan and zoom, a readable scrim, the agency chip, the caption card and the end card. The live preview runs the same drawing code at half size.</li>
          <li><strong>Encoding.</strong> Frames go to the browser&apos;s own H.264 encoder through WebCodecs, muxed into MP4 by Mediabunny. Browsers without it fall back to ffmpeg.wasm, which downloads a 35 MB encoder from jsDelivr first.</li>
          <li><strong>Download.</strong> The MP4 is built in memory with the index at the front (&ldquo;fast start&rdquo;) and offered as a download. Nothing is uploaded.</li>
        </ol>
      </Section>

      <Section id="measured" title="Render times (measured)">
        <RenderTable />
        {ffmpegRun && (
          <p className="m-0 max-w-3xl text-muted">
            The fallback took {secs(ffmpegRun.ms)} against {secs(chromeRun.ms)} for WebCodecs, including {secs(ffmpegRun.loadMs)} to fetch the encoder. It converts its frames to the TV colour range that phones expect, and its files look the same as the fast path&apos;s.
          </p>
        )}
      </Section>

      <Section id="browsers" title="What works where">
        <p className="m-0 max-w-3xl text-muted">
          Measured rows were run on this Mac on {dateLabel(ENGINE_RUN.measured)} by <code className="mono">scripts/engines.mts</code>, which makes the vertical sample video and checks it with ffprobe. Playwright&apos;s WebKit and Firefox are test builds, close to but not the same as Safari and Firefox. Documented rows weren&apos;t tested here.
        </p>
        <div className="relative overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="Browser support">
          <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
            <thead className="bg-limestone/70">
              <tr>
                <th scope="col" className="p-3">Browser</th>
                <th scope="col" className="p-3">Encoder used</th>
                <th scope="col" className="p-3">Result</th>
                <th scope="col" className="p-3">Basis</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line align-top">
                <th scope="row" className="p-3">{SAMPLE_RUN.browser.replace(", headless", "")}, macOS</th>
                <td className="p-3">WebCodecs, H.264 High</td>
                <td className="p-3">All three formats, plus the fallback; see the table above</td>
                <td className="p-3">Measured</td>
              </tr>
              {ENGINE_RUN.runs.map((r) => (
                <tr key={r.browser} className="border-t border-line align-top">
                  <th scope="row" className="p-3">
                    {r.browser}
                    {r.version ? ` ${r.version}` : ""}
                  </th>
                  <td className="p-3">{r.engine ? `${r.engine === "webcodecs" ? "WebCodecs" : "ffmpeg.wasm"}, H.264 ${r.probe?.profile}` : "—"}</td>
                  <td className="p-3">
                    {r.probe && r.ms ? `Vertical video in ${secs(r.ms)}, ${mb(r.bytes!)}, ${r.probe.nb_read_frames} frames, ${r.probe.duration.toFixed(1)} s` : r.error}
                  </td>
                  <td className="p-3">{r.error ? "Tried; not measured" : "Measured"}</td>
                </tr>
              ))}
              <tr className="border-t border-line align-top">
                <th scope="row" className="p-3">Safari 16.4 or later (Mac, iPhone, iPad)</th>
                <td className="p-3">WebCodecs, H.264 Constrained Baseline</td>
                <td className="p-3">Expected to work, as in Playwright&apos;s WebKit. Mediabunny picks Baseline to avoid a known Safari encoder stall</td>
                <td className="p-3">
                  Documented: <Cite id="webkit-164">WebKit</Cite>
                </td>
              </tr>
              <tr className="border-t border-line align-top">
                <th scope="row" className="p-3">Firefox 130 or later, desktop</th>
                <td className="p-3">WebCodecs</td>
                <td className="p-3">Expected to work; Mediabunny patches two known Firefox H.264 quirks</td>
                <td className="p-3">
                  Documented: <Cite id="firefox-130">MDN</Cite>
                </td>
              </tr>
              <tr className="border-t border-line align-top">
                <th scope="row" className="p-3">Firefox for Android</th>
                <td className="p-3">ffmpeg.wasm fallback</td>
                <td className="p-3">No WebCodecs yet, so the slower fallback runs</td>
                <td className="p-3">
                  Documented: <Cite id="firefox-android">Bugzilla</Cite>
                </td>
              </tr>
              <tr className="border-t border-line align-top">
                <th scope="row" className="p-3">Chrome on Android</th>
                <td className="p-3">WebCodecs where the phone can encode H.264 at 1080p, else the fallback</td>
                <td className="p-3">Older 32-bit phones have no software encoder and rely on the phone&apos;s hardware one</td>
                <td className="p-3">
                  Documented: <Cite id="chromium-codecs">Chromium source</Cite>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="card grid max-w-3xl gap-2 p-5">
          <h3 className="m-0 text-lg">Bugs found while measuring</h3>
          <p className="m-0 text-muted">
            In Playwright&apos;s WebKit, drawing text at zero opacity (the first frame of a fade) left that font and size blank for every later frame, so videos came out with empty caption boxes. Bullnose now never draws invisible text, a unit test enforces it, and the WebKit run above is after the fix. Chrome for Testing and WebKit also mark their files as full colour range where Chrome 159 doesn&apos;t; decoded frames match Chrome&apos;s to within normal encoding noise.
          </p>
        </div>
      </Section>

      <Section id="checks" title="The caption checks">
        <p className="m-0 max-w-3xl text-muted">
          Run in the browser on every edit; the server runs the same checks on every script it writes. A blocking problem stops approval; a warning asks for a second look. They catch the common ways a listing video misleads, not every possible one, and they aren&apos;t legal advice.
        </p>
        <ul className="m-0 grid list-none gap-3 p-0">
          {CHECKS.map((c) => (
            <li key={c.what} className="card grid gap-1 p-4 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-4">
              <div className="grid gap-1">
                <p className="m-0">{c.what}</p>
                {c.why && (
                  <p className="m-0 text-sm text-muted">
                    Based on: <Cite id={c.why} />
                  </p>
                )}
              </div>
              <span className="w-fit rounded-full bg-clay-50 px-3 py-1 text-sm font-semibold text-clay">{c.level}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="script" title="The script writer">
        <div className="grid max-w-3xl gap-3">
          <p className="m-0">
            <strong>Template (always on).</strong> Builds the script from the listing&apos;s own words: a hook with the bedrooms, suburb and best location feature, the features over their matching room photos, the specs, the price and the inspection. Timing is set from reading speed, then fitted to 30 to 45 seconds.
          </p>
          <p className="m-0">
            <strong>Claude (off on this site until a key is added).</strong> When <code className="mono">ANTHROPIC_API_KEY</code> is set, the server asks Claude (model from <code className="mono">BULLNOSE_MODEL</code>, default <code className="mono">claude-opus-5-5</code>) for captions through a strict tool schema that can only pick photos from this listing. Its output goes through the same checks and the same human approval. It receives the listing&apos;s text, never the photos. If the call fails, the template script is used and the page says so. This path is <strong>unverified</strong>: it has been tested against a stubbed client, not a live key.
          </p>
          <p className="m-0 text-muted">The script endpoint is rate-limited per server instance (120 scripts an hour and 20 Claude scripts a day per visitor).</p>
        </div>
      </Section>

      <Section id="formats" title="Formats and safe zones">
        <div className="relative overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="Output formats">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead className="bg-limestone/70">
              <tr>
                <th scope="col" className="p-3">Format</th>
                <th scope="col" className="p-3">Size</th>
                <th scope="col" className="p-3">Bitrate</th>
                <th scope="col" className="p-3">For</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line"><th scope="row" className="p-3">Vertical 9:16</th><td className="p-3 mono">1080 × 1920</td><td className="p-3 mono">6 Mbps</td><td className="p-3">Reels, TikTok, YouTube Shorts, Stories</td></tr>
              <tr className="border-t border-line"><th scope="row" className="p-3">Square 1:1</th><td className="p-3 mono">1080 × 1080</td><td className="p-3 mono">4.5 Mbps</td><td className="p-3">Instagram and Facebook feeds</td></tr>
              <tr className="border-t border-line"><th scope="row" className="p-3">Wide 16:9</th><td className="p-3 mono">1920 × 1080</td><td className="p-3 mono">6 Mbps</td><td className="p-3">YouTube, LinkedIn, your website</td></tr>
            </tbody>
          </table>
        </div>
        <p className="m-0 max-w-3xl text-muted">
          All are H.264 MP4 at 30 fps, silent. In vertical video, captions and the end card details stay inside Meta&apos;s published safe zone, keeping 14% at the top, 35% at the bottom and 6% at each side clear (<Cite id="meta-reels">Meta Ads Guide</Cite>); only the photo sits under the app&apos;s own buttons. Limits checked: <Cite id="tiktok">TikTok</Cite>, <Cite id="shorts">YouTube Shorts</Cite>, <Cite id="youtube-encoding">YouTube encoding</Cite>, <Cite id="linkedin">LinkedIn</Cite>.
        </p>
      </Section>

      <Section id="photos" title="Photo credits">
        <p className="m-0 max-w-3xl text-muted">
          The sample photos are real Pexels photos of a coastal home whose location isn&apos;t given. Ashdown &amp; Pell Property, Imogen Varley and the City Beach listing are fictional, and the end card says so. Each photo page and credit was checked on {CHECKED}. Bullnose crops and pans the photos and never alters them. Under the <Cite id="pexels-licence">Pexels License</Cite> credit isn&apos;t required, but it&apos;s given here anyway.
        </p>
        <div className="relative overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="Photo credits">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead className="bg-limestone/70">
              <tr>
                <th scope="col" className="p-3">Photo</th>
                <th scope="col" className="p-3">Photographer</th>
                <th scope="col" className="p-3">Source</th>
              </tr>
            </thead>
            <tbody>
              {PHOTOS.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <th scope="row" className="p-3 font-normal">{p.alt}</th>
                  <td className="p-3">
                    <a href={p.credit!.profile} rel="noopener">
                      {p.credit!.name}
                    </a>
                  </td>
                  <td className="p-3">
                    <a href={p.credit!.page} rel="noopener">
                      Pexels photo page<span className="sr-only">: {p.alt}</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="sound" title="Sound">
        <p className="m-0 max-w-3xl">
          There is no music or voice-over. Music is only acceptable under a licence that covers advertising a property on every platform it&apos;s posted to, and rather than ship a track whose terms might not, the videos are silent. If you want sound, add it in the app you post from, using that app&apos;s own licensed library.
        </p>
      </Section>

      <Section id="licences" title="Licences">
        <ul className="m-0 grid max-w-3xl gap-2 pl-5">
          <li>
            <Cite id="mediabunny">Mediabunny</Cite> 1.66.8, the MP4 muxer: MPL-2.0, used unmodified.
          </li>
          <li>
            <Cite id="ffmpegwasm">ffmpeg.wasm</Cite> 0.13.0: the JavaScript wrapper is MIT. The core it loads (@ffmpeg/core 0.13.0, built with libx264) is GPL-2.0-or-later; it&apos;s fetched unmodified from jsDelivr only when the fallback runs and isn&apos;t part of this site&apos;s code. Its source is in the ffmpeg.wasm repository.
          </li>
          <li>H.264 is covered by patents. The fast path uses the encoder your browser or operating system already ships; whether your use of any H.264 encoder needs a patent licence is a question for your own adviser.</li>
          <li>
            <Cite id="webawesome">Web Awesome</Cite> 3.16.0 (free components only), the UI kit: MIT.
          </li>
          <li>
            Remotion is not used. For the record, its <Cite id="remotion">licence</Cite> is free for companies with up to 3 employees.
          </li>
          <li>Typefaces: Epilogue, Public Sans and Red Hat Mono, under the SIL Open Font License, served by next/font.</li>
        </ul>
      </Section>

      <Section id="sources" title="Sources">
        <p className="m-0 max-w-3xl text-muted">Rules and specs change. Each was read on the date shown; check the source before relying on it.</p>
        <ul className="m-0 grid list-none gap-3 p-0">
          {SOURCES.map((s) => (
            <li key={s.id} id={`source-${s.id}`} className="grid gap-1 border-l-4 border-line pl-4">
              <a href={s.url} rel="noopener" className="font-semibold">
                {s.title}
              </a>
              <span className="text-sm text-muted">
                {s.publisher} · read {s.read}
              </span>
              <span className="text-sm">{s.use}</span>
            </li>
          ))}
        </ul>
        <p className="m-0 text-sm text-muted">
          Back to <Link href="/studio">make a video</Link>.
        </p>
      </Section>
    </div>
  )
}
