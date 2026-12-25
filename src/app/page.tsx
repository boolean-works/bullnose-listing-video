import Link from "next/link"
import { RenderTable } from "@/components/render-table"
import { mb, SAMPLE_RUN, secs } from "@/content/runs"
import { SAMPLE } from "@/content/sample"

const vertical = SAMPLE_RUN.renders.find((r) => r.aspect === "9:16" && r.engine === "webcodecs")!

const STEPS = [
  { n: "1", title: "Choose the listing", body: "Use the sample, or drop in up to 15 photos and type the facts: suburb, price as advertised, beds, baths, features, inspection time." },
  { n: "2", title: "Check the script", body: "Bullnose writes a 30 to 45 second script from the listing (Claude when it's switched on, a fixed template when not). Every caption is checked against the listing, then a named person approves it." },
  { n: "3", title: "Set the look", body: "Your brand colour and accent. Text colour is picked for contrast automatically, so captions stay readable." },
  { n: "4", title: "Make the MP4s", body: "Vertical 9:16 for Reels, TikTok and Shorts, plus 1:1 and 16:9 for feeds. Rendered in your browser and downloaded straight away." },
]

const GUARDS = [
  { title: "Captions can only say what the listing says", body: "Any number in a caption must appear in the listing. Promises of capital growth, rental yield or returns are blocked; superlatives and pressure phrases are flagged." },
  { title: "The price is printed exactly as entered", body: "A dollar figure that isn't the listing's own price wording is blocked. In NSW, “offers over” and ranges wider than 10% are blocked too." },
  { title: "A person approves every script", body: "No video can be made until someone types their name and approves. Editing anything afterwards withdraws the approval." },
  { title: "Photos are cropped and panned, never altered", body: "No virtual staging, sky swaps or object removal. Stock photos are credited, and the sample is labelled fictional on the end card." },
  { title: "Text stays out of the app's way", body: "Captions sit inside Meta's published safe zone for vertical video, clear of the buttons and captions Reels and TikTok draw on top." },
  { title: "Nothing leaves your browser", body: "Photos are drawn and encoded on your device. The only server call is the script writer, and it sees text, never photos." },
]

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-limestone/50">
        <div className="wrap grid items-center gap-10 py-10 md:grid-cols-[1fr_auto] md:py-14">
          <div className="grid max-w-2xl gap-5">
            <p className="eyebrow m-0">Listing videos for Australian agents</p>
            <h1 className="m-0 text-4xl leading-[1.08] sm:text-5xl">Every listing gets a vertical video, ready to post.</h1>
            <p className="m-0 text-lg text-muted">
              Pick a listing, approve the captions, and Bullnose makes a 30 to 45 second MP4 with burned-in captions, your colours and an end card. Square and widescreen versions come with it. It all runs in your browser.
            </p>
            <p className="m-0 text-lg">
              The sample&apos;s {SAMPLE_RUN.renders[0].probe.duration.toFixed(0)} second vertical video took <strong>{secs(vertical.ms)}</strong> to make on a MacBook Air (M4) in Chrome.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/studio" className="btn btn-primary">
                Make a video
              </Link>
              <Link href="/how-it-works" className="btn btn-quiet">
                How it works
              </Link>
            </div>
          </div>
          <figure className="m-0 grid justify-items-center gap-2">
            <video
              className="aspect-[9/16] w-[220px] rounded-2xl bg-night shadow-lg sm:w-[260px]"
              controls
              playsInline
              preload="none"
              poster="/sample/poster-9x16.jpg"
              width={260}
              height={462}
              aria-describedby="sample-caption"
            >
              <source src="/sample/sample-9x16.mp4" type="video/mp4" />
            </video>
            <figcaption id="sample-caption" className="max-w-[260px] text-center text-sm text-muted">
              Made by Bullnose from the sample listing. Silent by design. <a href="/sample/sample-9x16.mp4" download="bullnose-sample-9x16.mp4">Download ({mb(SAMPLE_RUN.sampleVideoBytes)})</a>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="wrap grid gap-6 py-12" aria-labelledby="steps">
        <h2 id="steps" className="m-0 text-3xl">Four steps</h2>
        <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="card grid content-start gap-2 p-5">
              <span className="mono text-2xl font-medium text-clay" aria-hidden="true">
                {s.n}
              </span>
              <h3 className="m-0 text-lg">{s.title}</h3>
              <p className="m-0 text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap stack grid gap-5 py-6" aria-labelledby="measured">
        <div className="grid gap-2">
          <h2 id="measured" className="m-0 text-3xl">Measured, not promised</h2>
          <p className="m-0 max-w-3xl text-muted">
            The sample listing ({SAMPLE.suburb} {SAMPLE.state}, {SAMPLE.beds} bed, {SAMPLE.photos.length} photos) rendered in every format, and once more with the fallback encoder that browsers without WebCodecs get. Every file was checked with ffprobe.
          </p>
        </div>
        <RenderTable />
      </section>

      <section className="wrap grid gap-6 py-12" aria-labelledby="guards">
        <h2 id="guards" className="m-0 text-3xl">Built so a video can&apos;t mislead buyers</h2>
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 lg:grid-cols-3">
          {GUARDS.map((g) => (
            <li key={g.title} className="card grid content-start gap-2 p-5">
              <h3 className="m-0 text-lg">{g.title}</h3>
              <p className="m-0 text-muted">{g.body}</p>
            </li>
          ))}
        </ul>
        <p className="m-0 text-sm text-muted">
          The checks follow the Australian Consumer Law and WA and NSW guidance; the sources and the dates they were read are on <Link href="/how-it-works#checks">How it works</Link>. They catch the common problems, not every one, and they aren&apos;t legal advice.
        </p>
      </section>

      <section className="wrap grid gap-4 pb-4" aria-labelledby="limits">
        <h2 id="limits" className="m-0 text-2xl">What it doesn&apos;t do</h2>
        <ul className="m-0 grid gap-1 pl-5 text-muted">
          <li>No music or voice-over. Videos are silent, so there&apos;s no music licence to get wrong. Add sound in the app you post from if you want it.</li>
          <li>It doesn&apos;t post to your accounts. You download the MP4 and upload it where you like.</li>
          <li>The AI script writer only runs when the site has a Claude API key. Without one you get the template script, and the page says so.</li>
          <li>It hasn&apos;t been tested on a real phone yet. Phones that can&apos;t encode H.264 in the browser get the fallback, which downloads a 35 MB encoder first and is much slower.</li>
        </ul>
      </section>
    </>
  )
}
