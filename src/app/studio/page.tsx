import type { Metadata } from "next"
import { Studio } from "@/components/studio/studio"
import { SAMPLE } from "@/content/sample"

export const metadata: Metadata = {
  title: "Make a listing video",
  description: "Choose the sample listing or add your own photos and facts, check and approve the captions, then make the MP4s in your browser.",
}

export default function StudioPage() {
  return (
    <div className="wrap py-8">
      <h1 className="mb-2 mt-0 text-3xl sm:text-4xl">Make a listing video</h1>
      <p className="mb-6 mt-0 max-w-2xl text-muted">Four steps: the listing, the script (checked against the listing and approved by you), the look, then the video. It all runs in this browser.</p>
      <Studio sample={SAMPLE} />
    </div>
  )
}
