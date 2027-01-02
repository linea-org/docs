import type { Folder, Root } from "fumadocs-core/page-tree"

/** The parts of the docs. The header switches between them, and the sidebar shows one at a time. */
export const sections = [
  { title: "Guides", href: "/docs/guides" },
  { title: "Examples", href: "/docs/examples" },
  { title: "Reference", href: "/docs/reference" },
  { title: "Explanation", href: "/docs/explanation" },
]

export type Section = (typeof sections)[number]

/** Getting started has its own address but is the first page of Guides. */
export const gettingStartedUrl = "/docs/getting-started"

export function sectionFolder(tree: Root, href: string) {
  return tree.children.find(
    (node): node is Folder => node.type === "folder" && node.index?.url === href
  )
}

export function availableSections(tree: Root) {
  return sections.filter(({ href }) => sectionFolder(tree, href))
}

function isUnder(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** The section a page belongs to. The home page and /docs belong to none. */
export function findSection(pathname: string): Section | undefined {
  return isUnder(pathname, gettingStartedUrl)
    ? sections[0]
    : sections.find(({ href }) => isUnder(pathname, href))
}
