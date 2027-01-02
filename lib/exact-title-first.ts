import type { SortedResult } from "fumadocs-core/search"

/** Search results come as pages, each followed by its matches. The page named exactly like the query leads. */
export function exactTitleFirst(results: SortedResult[], query: string) {
  const wanted = query.trim().toLowerCase()
  const start = results.findIndex(
    ({ type, content }) =>
      type === "page" &&
      content.replace(/<\/?mark>/g, "").toLowerCase() === wanted
  )
  if (start < 1) return results
  const rest = results.slice(start + 1)
  const next = rest.findIndex(({ type }) => type === "page")
  const end = next === -1 ? results.length : start + 1 + next
  return [
    ...results.slice(start, end),
    ...results.slice(0, start),
    ...results.slice(end),
  ]
}
