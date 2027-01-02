"use client"

import { ArrowUp } from "lucide-react"

export function TocPlate() {
  return (
    <div className="mt-3 flex pt-6 pb-2">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
        data-tip="Back to top"
        className="btn btn-quiet btn-icon -ms-2.5"
      >
        <ArrowUp aria-hidden="true" />
      </button>
    </div>
  )
}
