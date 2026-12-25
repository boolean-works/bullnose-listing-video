import Link from "next/link"
import { CHECKED, NAME } from "@/lib/site"

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-limestone/60">
      <div className="wrap grid gap-2 py-8 text-sm text-muted">
        <p className="m-0">
          {NAME} is a Boolean Works product · <a href="https://booleanworks.com">booleanworks.com</a>
        </p>
        <p className="m-0">
          Business details shown are sample content. The agency, agent and home in the sample listing are fictional; the photos are from Pexels, credited on{" "}
          <Link href="/how-it-works#photos">How it works</Link>. Videos are made in your browser and never uploaded. <Link href="/how-it-works#sources">Sources checked {CHECKED}</Link>.
        </p>
      </div>
    </footer>
  )
}
