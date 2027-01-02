"use client"

import { HeaderTools } from "@/components/header-tools"
import { websiteUrl } from "@/lib/shared"
import { ArrowUpRight } from "lucide-react"

/** What the header has no room for on a phone. */
export function DocsSidebarFooter() {
  return (
    <div className="flex items-center justify-between border-t border-fd-border px-4 py-3">
      <a href={websiteUrl} className="btn btn-quiet -ms-3 gap-1!">
        getlinea.app
        <ArrowUpRight aria-hidden="true" />
      </a>
      <HeaderTools />
    </div>
  )
}
