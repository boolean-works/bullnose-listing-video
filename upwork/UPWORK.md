# Bullnose: Upwork portfolio entry

## Project title (≤70)
Bullnose: Real Estate Listing Videos Rendered in the Browser

## Your role (≤100)
Designed and built it end to end: video renderer, caption checks, AI script adapter, studio UI

## Project description (≤600)
A web app that turns a property listing into a 30 to 45 second vertical video for Reels, TikTok and Shorts, plus square and widescreen cuts, with burned-in captions, brand colours and an end card. Every caption is checked against the listing: invented figures, wrong price wording and investment promises are blocked, following Australian consumer law, and a person approves before rendering. Video is encoded on the device with WebCodecs, with an ffmpeg.wasm fallback. Measured: the 40 second sample renders in 5.5 s on a MacBook Air M4. Next.js 16, Claude (optional).

## Skills (5)
1. Video Production Automation
2. Next.js
3. TypeScript
4. WebCodecs
5. Real Estate Marketing

## Shorter description (≤300)
A listing video maker for real estate agents: paste or choose a listing, approve captions checked against its facts and price, and download ready-to-post MP4s in 9:16, 1:1 and 16:9, rendered in the browser with WebCodecs and an ffmpeg.wasm fallback. Nothing is uploaded.

## Links
- Live: https://bullnose-listing-video.vercel.app
- Code: https://github.com/boolean-works/bullnose-listing-video

## Images (1600×1200, upload in this order)
1. `01-cover.png`: headline, the script step with its live preview, and the vertical video's opening frame on a phone
2. `02-formats.png`: real frames from the three MP4s made for the sample listing (hook, feature, price, end card; square; wide)
3. `03-script.png`: the script written from the listing's facts, with photos, timings and the live preview
4. `04-checks.png`: an invented bedroom count, "guaranteed capital growth" and "best street" caught, approval locked
5. `05-render.png`: finished videos with render time, size and the download button
6. `06-mobile.png`: choosing the listing, checking captions and downloading the video on a phone
7. `07-measured.png`: what works in which browser, measured or documented, with sources

Note: Ashdown & Pell Property, agent Imogen Varley and the City Beach listing are fictional, not a client. The photos are real Pexels stock of a coastal home, credited with each photographer and photo page. Render times come from scripted runs of the real studio on one Mac, and the site says how they were measured. The Claude script writer is built but off on the demo (no key) and marked unverified; the template writer runs instead.
