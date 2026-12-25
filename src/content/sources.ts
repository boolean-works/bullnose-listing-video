/**
 * Every rule, spec and licence the site relies on, with the date it was read. Rules change: re-read these before
 * relying on them, and treat none of this as legal advice.
 */
export interface Source {
  id: string
  title: string
  publisher: string
  url: string
  read: string
  /** What Bullnose takes from it. */
  use: string
}

export const SOURCES: Source[] = [
  {
    id: "acl",
    title: "Australian Consumer Law (WA), s 18 and s 30",
    publisher: "WA Legislation",
    url: "https://www.legislation.wa.gov.au/legislation/prod/filestore.nsf/FileURL/mrdoc_49034.htm/$FILE/Australian%20Consumer%20Law%20(WA)%20-%20%5B00-b0-00%5D.html?OpenElement",
    read: "24 Dec 2026",
    use: "s 18 bans misleading or deceptive conduct. s 30 bans false or misleading claims about land, including its price, location, characteristics and facilities. The caption checks follow these.",
  },
  {
    id: "wa-selling",
    title: "Selling a property (updated 25 Jun 2026)",
    publisher: "Consumer Protection WA",
    url: "https://www.consumerprotection.wa.gov.au/selling-property-0",
    read: "24 Dec 2026",
    use: "False or misleading claims are not allowed “in writing or in photographs”, and advertising below the asking price is illegal. Hence: the price is printed exactly as entered, and photos are cropped, never altered.",
  },
  {
    id: "wa-code",
    title: "Real Estate and Business Agents and Sales Representatives Code of Conduct 2016, cl 11 and cl 23",
    publisher: "WA Legislation",
    url: "https://www.legislation.wa.gov.au/legislation/prod/filestore.nsf/FileURL/mrdoc_29221.htm/$FILE/Real%20Estate%20and%20Business%20Agents%20and%20Sales%20Representatives%20Code%20of%20Conduct%202016%20-%20%5B00-a0-01%5D.html",
    read: "24 Dec 2026",
    use: "Agents must not mislead (cl 11) and may only advertise a price the seller has authorised (cl 23(2)(a)). Hence: a person approves every script before any video is made.",
  },
  {
    id: "wa-ai",
    title: "House hunting in the age of AI (19 Nov 2026)",
    publisher: "WA Commissioner for Consumer Protection",
    url: "https://consumerprotection.wa.gov.au/announcements/the-commissioner-house-hunting-the-age-of-ai",
    read: "24 Dec 2026",
    use: "Exaggerated or modified listing images can mislead. Bullnose never edits a photo and states that on screen.",
  },
  {
    id: "nsw",
    title: "Underquoting guidance (updated 8 Jul 2026)",
    publisher: "NSW Government",
    url: "https://www.nsw.gov.au/housing-and-construction/property-professionals/working-as-an-agent/underquoting-guidance",
    read: "24 Dec 2026",
    use: "NSW bans “offers over” and “$X+” style prices and caps a price range at 10%. The checks block both for NSW listings. No equivalent WA rule was found.",
  },
  {
    id: "pexels-licence",
    title: "Pexels License",
    publisher: "Pexels",
    url: "https://www.pexels.com/license/",
    read: "24 Dec 2026",
    use: "Free commercial use, “Attribution is not required”, photos may be modified. Not allowed: implying endorsement, selling unaltered copies, redistribution. Bullnose credits every photographer anyway.",
  },
  {
    id: "pexels-terms",
    title: "Terms of Service, section 5 (updated 20 Oct 2026)",
    publisher: "Pexels",
    url: "https://www.pexels.com/terms-of-service/",
    read: "24 Dec 2026",
    use: "Content can't be used in a misleading way, and no property releases are given. The sample home is labelled fictional, and the photos are credited as stock.",
  },
  {
    id: "meta-reels",
    title: "Instagram Reels ads: specs and safe zone",
    publisher: "Meta Ads Guide",
    url: "https://www.facebook.com/business/ads-guide/update/video/instagram-reels?locale=en_GB",
    read: "24 Dec 2026",
    use: "9:16; keep “14% of the top, 35% of the bottom and 6% on each side” free of text. Bullnose uses exactly this safe zone for vertical video.",
  },
  {
    id: "tiktok",
    title: "Video ads specifications",
    publisher: "TikTok Ads",
    url: "https://ads.tiktok.com/help/article/video-ads-specifications",
    read: "24 Dec 2026",
    use: "9:16, at least 540 × 960, up to 500 MB. A Bullnose vertical video is 1080 × 1920 and about 30 MB.",
  },
  {
    id: "shorts",
    title: "Upload YouTube Shorts",
    publisher: "YouTube Help",
    url: "https://support.google.com/youtube/answer/15424877",
    read: "24 Dec 2026",
    use: "Shorts can run up to 3 minutes. Bullnose videos are 30 to 45 seconds.",
  },
  {
    id: "youtube-encoding",
    title: "Recommended upload encoding settings",
    publisher: "YouTube Help",
    url: "https://support.google.com/youtube/answer/1722171",
    read: "24 Dec 2026",
    use: "MP4, H.264, about 8 Mbps for 1080p at 24 to 30 fps. Bullnose writes MP4/H.264 at 30 fps, 4.5 to 6 Mbps.",
  },
  {
    id: "linkedin",
    title: "Video specifications",
    publisher: "LinkedIn Help",
    url: "https://www.linkedin.com/help/linkedin/answer/a548372",
    read: "24 Dec 2026",
    use: "Videos from 3 seconds to 15 minutes. The 16:9 and 1:1 files suit LinkedIn and Facebook feeds.",
  },
  {
    id: "webkit-164",
    title: "WebKit features in Safari 16.4",
    publisher: "WebKit",
    url: "https://webkit.org/blog/13966/webkit-features-in-safari-16-4/",
    read: "24 Dec 2026",
    use: "Safari 16.4 added the video part of WebCodecs, so Safari can use the fast path.",
  },
  {
    id: "firefox-130",
    title: "Firefox 130 for developers",
    publisher: "MDN",
    url: "https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/130",
    read: "24 Dec 2026",
    use: "WebCodecs shipped in desktop Firefox 130. Firefox for Android doesn't have it yet, so it gets the ffmpeg.wasm fallback.",
  },
  {
    id: "firefox-android",
    title: "Bug 1934008: Ship Web Codecs on Android",
    publisher: "Mozilla Bugzilla",
    url: "https://bugzilla.mozilla.org/show_bug.cgi?id=1934008",
    read: "24 Dec 2026",
    use: "Still open, so Firefox for Android has no WebCodecs encoder.",
  },
  {
    id: "chromium-codecs",
    title: "media_options.gni (OpenH264 build flags)",
    publisher: "Chromium source",
    url: "https://chromium.googlesource.com/chromium/src/+/main/media/media_options.gni",
    read: "24 Dec 2026",
    use: "Chrome's software H.264 encoder is left out on 32-bit ARM Android, where encoding depends on the phone's hardware encoder.",
  },
  {
    id: "mediabunny",
    title: "Mediabunny (MPL-2.0)",
    publisher: "Vanilagy/mediabunny on GitHub",
    url: "https://github.com/Vanilagy/mediabunny",
    read: "24 Dec 2026",
    use: "The MP4 muxer on the fast path. Used unmodified; MPL-2.0 allows closed-source commercial use.",
  },
  {
    id: "ffmpegwasm",
    title: "ffmpeg.wasm",
    publisher: "ffmpegwasm/ffmpeg.wasm on GitHub",
    url: "https://github.com/ffmpegwasm/ffmpeg.wasm",
    read: "24 Dec 2026",
    use: "The fallback encoder. The JavaScript wrapper is MIT; the core (@ffmpeg/core 0.13.0, with libx264) is GPL-2.0-or-later and is loaded unmodified from jsDelivr, not bundled.",
  },
  {
    id: "webawesome",
    title: "Web Awesome",
    publisher: "Font Awesome",
    url: "https://webawesome.com",
    read: "24 Dec 2026",
    use: "The UI kit (free components only, MIT).",
  },
  {
    id: "remotion",
    title: "Remotion licence",
    publisher: "Remotion",
    url: "https://www.remotion.dev/docs/license/pricing",
    read: "24 Dec 2026",
    use: "Not used. Recorded because the brief asked: its free licence covers companies with up to 3 employees; larger teams pay.",
  },
]

export const source = (id: string): Source => {
  const s = SOURCES.find((x) => x.id === id)
  if (!s) throw new Error(`Unknown source ${id}`)
  return s
}
