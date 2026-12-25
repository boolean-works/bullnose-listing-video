import Link from "next/link"

export default function NotFound() {
  return (
    <div className="wrap grid max-w-2xl gap-4 py-16">
      <p className="eyebrow m-0">404</p>
      <h1 className="m-0 text-4xl">That page isn&apos;t here</h1>
      <p className="m-0 text-muted">The link may be old or mistyped.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/studio" className="btn btn-primary">
          Make a video
        </Link>
        <Link href="/" className="btn btn-quiet">
          Home
        </Link>
      </div>
    </div>
  )
}
