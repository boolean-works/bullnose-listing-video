import type { Metadata, Viewport } from "next"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { NAME, SITE } from "@/lib/site"
import { body, display, mono } from "./fonts"
import "@awesome.me/webawesome/dist/styles/themes/default.css"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${NAME}: a property listing in, a ready-to-post video out`, template: `%s · ${NAME}` },
  description: `${NAME} turns a property listing into a 30 to 45 second vertical video with burned-in captions and an end card, plus square and widescreen versions, rendered in your browser. Every caption is checked against the listing and approved by a person first.`,
  openGraph: { type: "website", siteName: NAME, url: SITE, images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#a63d1c" }

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-AU" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="flex min-h-dvh flex-col">
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  )
}
