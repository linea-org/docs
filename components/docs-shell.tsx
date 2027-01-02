import { DocsMobileAskTrigger } from "@/components/docs-assistant"
import { DocsSidebarBanner } from "@/components/docs-sidebar-banner"
import { DocsSidebarFolder } from "@/components/docs-sidebar-folder"
import { DocsSidebarItem } from "@/components/docs-sidebar-item"
import { SiteHeader } from "@/components/site-header"
import { getSectionTree } from "@/lib/section-tree"
import { DocsLayout } from "fumadocs-ui/layouts/notebook"
import type { ReactNode } from "react"

/** The header, the sidebar and Ask Linea. On the home page the sidebar is only the phone's menu. */
export function DocsShell({
  children,
  home = false,
}: {
  children: ReactNode
  home?: boolean
}) {
  return (
    <DocsLayout
      tree={getSectionTree()}
      tabs={false}
      nav={{ mode: "top" }}
      slots={{ header: SiteHeader }}
      containerProps={{ className: home ? "docs-home" : undefined }}
      themeSwitch={{ enabled: false }}
      sidebar={{
        collapsible: false,
        "aria-label": "Section pages",
        className: "max-md:hidden",
        banner: DocsSidebarBanner,
        components: { Folder: DocsSidebarFolder, Item: DocsSidebarItem },
      }}
    >
      <DocsMobileAskTrigger />
      {children}
    </DocsLayout>
  )
}
