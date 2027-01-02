"use client"

import { availableSections, findSection } from "@/lib/sections"
import { useTreeContext } from "fumadocs-ui/contexts/tree"
import Link from "next/link"
import { usePathname } from "next/navigation"

export function SectionMenu({ className }: { className?: string }) {
  const { full } = useTreeContext()
  const pathname = usePathname()
  const current = findSection(pathname)

  return (
    <nav aria-label="Sections" className={className}>
      {availableSections(full).map(({ href, title }) => (
        <Link
          key={href}
          href={href}
          aria-current={
            href === current?.href
              ? pathname === href
                ? "page"
                : "location"
              : undefined
          }
          className="btn btn-quiet section-link"
        >
          {title}
        </Link>
      ))}
    </nav>
  )
}
