import { exactTitleFirst } from "@/lib/exact-title-first"
import type { SortedResult } from "fumadocs-core/search"
import { describe, expect, it } from "vitest"

function result(
  type: SortedResult["type"],
  content: string,
  id = content
): SortedResult {
  return { id, type, content, url: `/docs/${id}` }
}

const results = [
  result("page", "SDK"),
  result("text", "`startEnvironmentExecution`", "sdk-1"),
  result("page", "<mark>startEnvironmentExecution</mark>", "operation"),
  result("text", "POST /v1", "operation-1"),
  result("page", "API conventions", "conventions"),
]

const ids = (query: string) =>
  exactTitleFirst(results, query).map(({ id }) => id)

describe("exactTitleFirst", () => {
  it("leads with the page named like the query, and keeps its matches with it", () => {
    expect(ids(" startenvironmentexecution ")).toEqual([
      "operation",
      "operation-1",
      "SDK",
      "sdk-1",
      "conventions",
    ])
  })

  it("keeps the order when no page has that name, or it already leads", () => {
    const order = results.map(({ id }) => id)
    expect(ids("execution")).toEqual(order)
    expect(ids("SDK")).toEqual(order)
  })
})
