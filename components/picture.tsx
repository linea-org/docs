import type { ReactNode } from "react"

export type Scene = "river" | "dusk" | "rock" | "morning" | "ledge"

/** A crop of one of the website's paintings, with a small piece of Linea on it. Only for looks. */
export function Picture({
  scene,
  className = "",
  children,
}: {
  scene: Scene
  className?: string
  children?: ReactNode
}) {
  return (
    <span
      aria-hidden="true"
      data-scene={scene}
      className={`picture ${className}`}
    >
      {children}
    </span>
  )
}
