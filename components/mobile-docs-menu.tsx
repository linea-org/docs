"use client"

import { SidebarSection } from "@/components/docs-sidebar-folder"
import { DocsSidebarFooter } from "@/components/docs-sidebar-footer"
import { DocsSidebarItem } from "@/components/docs-sidebar-item"
import { LineaMark } from "@/components/linea-mark"
import {
  availableSections,
  findSection,
  sectionFolder,
  sections,
} from "@/lib/sections"
import { Dialog } from "@base-ui/react/dialog"
import type { Node } from "fumadocs-core/page-tree"
import { useTreeContext } from "fumadocs-ui/contexts/tree"
import { Menu, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

function PageLinks({ nodes }: { nodes: Node[] }) {
  return nodes.map((node, index) => {
    switch (node.type) {
      case "page":
        return <DocsSidebarItem key={node.url} item={node} />
      case "folder":
        return (
          <SidebarSection key={node.index?.url ?? index} item={node}>
            <PageLinks nodes={node.children} />
          </SidebarSection>
        )
      case "separator":
        return (
          <p key={index} className="side-item side-head">
            {node.name}
          </p>
        )
    }
  })
}

export function MobileDocsMenu({ className }: { className: string }) {
  const pathname = usePathname()
  const { full } = useTreeContext()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<string>()
  const shown = picked ?? (findSection(pathname) ?? sections[0]).href
  const folder = sectionFolder(full, shown)

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setPicked(undefined)
        setOpen(next)
      }}
    >
      <Dialog.Trigger className={className} aria-label="Open menu">
        <Menu aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Popup className="fixed inset-y-0 end-0 z-50 flex w-full max-w-80 flex-col bg-shell text-fd-foreground shadow-xl">
          <Dialog.Title className="sr-only">Docs menu</Dialog.Title>
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <Link
              href="/"
              onNavigate={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md font-semibold"
            >
              <LineaMark />
              Linea Docs
            </Link>
            <Dialog.Close
              className="btn btn-quiet btn-icon size-10!"
              aria-label="Close menu"
            >
              <X aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div
            role="group"
            aria-label="Sections"
            className="grid grid-cols-2 gap-1 px-4 pb-3"
          >
            {availableSections(full).map(({ href, title }) => (
              <button
                key={href}
                type="button"
                aria-pressed={shown === href}
                className="btn btn-quiet section-link min-h-10"
                onClick={() => setPicked(href)}
              >
                {title}
              </button>
            ))}
          </div>
          <nav
            aria-label={
              typeof folder?.name === "string"
                ? `${folder.name} pages`
                : "Pages"
            }
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-fd-border p-4"
            onClick={(event) => {
              if (
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.target instanceof Element &&
                event.target.closest("a")
              ) {
                setOpen(false)
              }
            }}
          >
            {folder && (
              <SidebarSection item={folder}>
                <PageLinks nodes={folder.children} />
              </SidebarSection>
            )}
          </nav>
          <DocsSidebarFooter />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
