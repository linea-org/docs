"use client"

import { useEffect } from "react"

/**
 * Marks the page while someone moves with Tab. Browsers treat a clicked input as keyboard focus,
 * so an input shows its ring only under this mark.
 */
export function KeyboardFocus() {
  useEffect(() => {
    const root = document.documentElement
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab") root.dataset.tabbing = ""
    }
    const handlePointerDown = () => {
      delete root.dataset.tabbing
    }
    window.addEventListener("keydown", handleKeyDown, true)
    window.addEventListener("pointerdown", handlePointerDown, true)
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true)
      window.removeEventListener("pointerdown", handlePointerDown, true)
    }
  }, [])
  return null
}
