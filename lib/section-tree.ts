import {
  findSection,
  gettingStartedUrl,
  sectionFolder,
  sections,
} from "@/lib/sections"
import { source } from "@/lib/source"
import { type Root, findNeighbour } from "fumadocs-core/page-tree"

/** The page tree with one folder for each section, under the name it has in the header. */
export function getSectionTree(): Root {
  const tree = source.getPageTree()
  const gettingStarted = sectionFolder(tree, gettingStartedUrl)
  return {
    ...tree,
    children: sections.flatMap(({ title, href }) => {
      const folder = sectionFolder(tree, href)
      if (!folder) return []
      const first = href === sections[0].href && gettingStarted?.index
      return [
        {
          ...folder,
          name: title,
          children: [
            ...(first ? [first, ...gettingStarted.children] : []),
            ...folder.children,
          ],
        },
      ]
    }),
  }
}

/** The previous and next page, without leaving the section. */
export function findSectionNeighbours(url: string) {
  const section = findSection(url)
  if (!section) return {}
  const tree = getSectionTree()
  const folder = sectionFolder(tree, section.href)
  return folder ? findNeighbour({ ...tree, children: [folder] }, url) : {}
}
