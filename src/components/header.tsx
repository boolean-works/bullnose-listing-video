import Link from "next/link"
import { NAME, NAV } from "@/lib/site"
import { Logo } from "./logo"

export function Header() {
  return (
    <header className="border-b border-line bg-paper/90">
      <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-1 py-2">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-xl font-extrabold text-ink no-underline">
          <Logo />
          {NAME}
        </Link>
        <nav aria-label="Main" className="flex basis-full gap-1 sm:basis-auto">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="flex min-h-11 items-center rounded-lg px-3 font-semibold text-ink no-underline hover:bg-limestone">
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
