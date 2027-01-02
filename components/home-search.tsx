"use client"

import { Dialog } from "@base-ui/react/dialog"
import { useSearchContext } from "fumadocs-ui/contexts/search"
import { Search } from "lucide-react"

/** Opens the search, as Cmd K does. */
export function SearchField({
  large = false,
  className = "",
}: {
  large?: boolean
  className?: string
}) {
  const { hotKey, dialogHandle } = useSearchContext()
  return (
    <Dialog.Trigger
      handle={dialogHandle}
      type="button"
      className={`field w-full text-start ${large ? "field-large" : ""} ${className}`}
    >
      <Search aria-hidden="true" />
      {large ? "Search the docs" : "Search"}
      <span aria-hidden="true" className="ms-auto flex gap-1 max-sm:hidden">
        {hotKey.map(({ display }, index) => (
          <kbd key={index} className="key">
            {display}
          </kbd>
        ))}
      </span>
    </Dialog.Trigger>
  )
}
