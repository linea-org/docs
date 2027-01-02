import type { ComponentProps } from "react"

/** A table wider than its page scrolls inside its own frame, with the keyboard too. */
export function ScrollingTable(props: ComponentProps<"table">) {
  return (
    <div
      role="group"
      aria-label="Table"
      tabIndex={0}
      className="my-6 prose-no-margin overflow-auto"
    >
      <table {...props} />
    </div>
  )
}
