import Link from "next/link"

export type CardItem = {
  title: string
  href: string
  about?: string
}

/** Large links: a name and one line. */
export function Cards({
  label,
  items,
  className = "",
}: {
  label: string
  items: CardItem[]
  className?: string
}) {
  return (
    <nav aria-label={label} className={`cards not-prose ${className}`}>
      {items.map(({ title, about, href }) => (
        <Link key={href} href={href} className="card">
          <span className="card-title">{title}</span>
          {about && <span className="card-about">{about}</span>}
        </Link>
      ))}
    </nav>
  )
}
