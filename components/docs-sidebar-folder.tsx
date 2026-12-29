"use client"

import { usePathname } from "fumadocs-core/framework"
import {
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderTrigger,
  SidebarItem,
  useFolder,
} from "fumadocs-ui/components/sidebar/base"
import { useTreePath } from "fumadocs-ui/contexts/tree"
import type * as PageTree from "fumadocs-core/page-tree"
import type { ReactNode } from "react"

const target =
  "flex items-center rounded-lg p-2 text-fd-foreground transition-colors hover:bg-fd-accent/50 max-md:min-h-11"

function Heading({ item }: { item: PageTree.Folder }) {
  const pathname = usePathname()
  const folder = useFolder()
  const className = `${target} flex-1 wrap-anywhere data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary`

  if (!item.index) return <span className={className}>{item.name}</span>

  return (
    <SidebarItem
      href={item.index.url}
      active={pathname === item.index.url}
      onClick={() => folder?.setOpen(true)}
      className={className}
    >
      {item.name}
    </SidebarItem>
  )
}

export function DocsSidebarFolder({
  item,
  children,
}: {
  item: PageTree.Folder
  children: ReactNode
}) {
  const path = useTreePath()

  return (
    <SidebarFolder
      active={path.includes(item)}
      defaultOpen={item.defaultOpen}
      className={item.children.length > 0 ? "mt-1.5 data-open:mb-2" : "mt-1.5"}
    >
      <div className="flex gap-0.5">
        <Heading item={item} />
        {item.children.length > 0 && (
          <SidebarFolderTrigger
            className={`${target} w-11 justify-end md:w-8 [&_svg]:size-4 [&_svg]:shrink-0`}
          >
            <span className="sr-only">Toggle {item.name} section</span>
          </SidebarFolderTrigger>
        )}
      </div>
      <SidebarFolderContent className="relative flex flex-col gap-0.5 pt-0.5 before:absolute before:inset-y-1 before:start-2.5 before:w-px before:bg-fd-border before:content-['']">
        {children}
      </SidebarFolderContent>
    </SidebarFolder>
  )
}
