import { Info, Lightbulb, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"

const icons = { note: Info, warning: TriangleAlert, tip: Lightbulb }

// The names Fumadocs uses for the same two.
const aliases = { info: "note", warn: "warning" } as const

export function Callout({
  type: name = "note",
  title,
  children,
}: {
  type?: keyof typeof icons | keyof typeof aliases
  title?: string
  children: ReactNode
}) {
  const type = name === "info" || name === "warn" ? aliases[name] : name
  const Icon = icons[type]
  return (
    <div data-type={type} className="callout not-prose">
      <Icon aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="callout-title">{title}</p>}
        {children}
      </div>
    </div>
  )
}
