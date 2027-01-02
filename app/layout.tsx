import "./global.css"
import { DocsSearchDialog } from "@/components/docs-search-dialog"
import { KeyboardFocus } from "@/components/keyboard-focus"
import { SiteAnalytics } from "@/components/site-analytics"
import { siteUrl } from "@/lib/shared"
import { RootProvider } from "fumadocs-ui/provider/next"
import type { Metadata } from "next"
import { Inter, Newsreader } from "next/font/google"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

/** The serif of the page titles, the same as on getlinea.app. */
const newsreader = Newsreader({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-newsreader",
})

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Linea Docs",
    template: "%s | Linea Docs",
  },
  description:
    "Documentation for Linea, the AI agent runtime and control plane from Linea Labs. Architecture, API, and security.",
  icons: "/assets/linea.svg",
}

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${newsreader.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <RootProvider search={{ SearchDialog: DocsSearchDialog }}>
          {children}
        </RootProvider>
        <KeyboardFocus />
        <SiteAnalytics />
      </body>
    </html>
  )
}
