"use client"

import { usePathname } from "fumadocs-core/framework"
import type * as PageTree from "fumadocs-core/page-tree"
import { SidebarItem } from "fumadocs-ui/components/sidebar/base"

/** A page in the sidebar. It stays marked on the pages below it, such as one API operation. */
export function DocsSidebarItem({
  item,
  isHead = false,
}: {
  item: PageTree.Item
  isHead?: boolean
}) {
  const pathname = usePathname()
  const active =
    pathname === item.url || (!isHead && pathname.startsWith(`${item.url}/`))
  return (
    <SidebarItem
      href={item.url}
      external={item.external}
      active={active}
      aria-current={
        pathname === item.url ? "page" : active ? "location" : undefined
      }
      className={`side-item ${isHead ? "side-head" : ""}`}
    >
      {item.name}
    </SidebarItem>
  )
}
