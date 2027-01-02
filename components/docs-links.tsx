import { Cards } from "@/components/cards"

type DocsLinkItem = {
  title: string
  href: string
  description?: string
}

/** Cards for other pages. */
export function DocsLinks({ items }: { items: DocsLinkItem[] }) {
  return (
    <Cards
      label="Pages"
      className="cards-docs"
      items={items.map(({ title, href, description }) => ({
        title,
        href,
        about: description,
      }))}
    />
  )
}
