"use client"

import { DocsAssistant } from "@/components/docs-assistant"
import { HeaderTools } from "@/components/header-tools"
import { SearchField } from "@/components/home-search"
import { LineaMark } from "@/components/linea-mark"
import { MobileDocsMenu } from "@/components/mobile-docs-menu"
import { SectionMenu } from "@/components/section-menu"
import { websiteUrl } from "@/lib/shared"
import { SearchTrigger } from "fumadocs-ui/layouts/shared/slots/search-trigger"
import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

/** The same bar on the home page and on every page inside. */
export function SiteHeader() {
  const pathname = usePathname()
  // The home page has its own, larger search.
  const isHome = pathname === "/"
  return (
    <header
      id="nd-subnav"
      className="sticky top-(--fd-docs-row-1) z-30 flex h-14 items-center gap-2 px-4 [grid-area:header] md:px-5 layout:[--fd-header-height:--spacing(14)]"
    >
      <a
        href={isHome ? "#home-content" : "#nd-page"}
        className="btn btn-main sr-only absolute start-4 focus:not-sr-only focus:absolute"
      >
        Skip to content
      </a>
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md font-semibold tracking-[-0.01em] whitespace-nowrap"
      >
        <LineaMark />
        <span>
          Linea{" "}
          <span className="font-normal text-fd-muted-foreground">Docs</span>
        </span>
      </Link>
      <SectionMenu className="ms-4 hidden items-center gap-0.5 lg:flex" />
      <div className="ms-auto flex items-center gap-2">
        <a href={websiteUrl} className="btn btn-quiet gap-1! max-md:hidden">
          getlinea.app
          <ArrowUpRight aria-hidden="true" />
        </a>
        {!isHome && (
          <SearchField className="w-60! max-xl:w-40! max-md:hidden" />
        )}
        <div className="max-md:hidden">
          <HeaderTools />
        </div>
        <div className="max-md:hidden">
          <DocsAssistant trigger="header" />
        </div>
        {!isHome && (
          <SearchTrigger className="btn btn-icon btn-quiet size-10! md:hidden" />
        )}
        <MobileDocsMenu
          className={`btn btn-icon btn-quiet -me-2 size-10! ${isHome ? "lg:hidden" : "md:hidden"}`}
        />
      </div>
    </header>
  )
}
