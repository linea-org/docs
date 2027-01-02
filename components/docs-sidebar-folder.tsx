"use client"

import { DocsSidebarItem } from "@/components/docs-sidebar-item"
import { findSection, sections } from "@/lib/sections"
import { usePathname } from "fumadocs-core/framework"
import type * as PageTree from "fumadocs-core/page-tree"
import type { ReactNode } from "react"

/** Only show the current section in the desktop sidebar. */
export function DocsSidebarFolder({
  item,
  children,
}: {
  item: PageTree.Folder
  children: ReactNode
}) {
  const section = findSection(usePathname()) ?? sections[0]
  const isSection = sections.some(({ href }) => item.index?.url === href)
  if (isSection && item.index?.url !== section.href) return null
  return <SidebarSection item={item}>{children}</SidebarSection>
}

export function SidebarSection({
  item,
  children,
}: {
  item: PageTree.Folder
  children: ReactNode
}) {
  return (
    <div className="side-group">
      {item.index ? (
        <DocsSidebarItem isHead item={{ ...item.index, name: item.name }} />
      ) : (
        <p className="side-item side-head">{item.name}</p>
      )}
      <div className="flex flex-col">{children}</div>
    </div>
  )
}
