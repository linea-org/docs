import { exactTitleFirst } from "@/lib/exact-title-first"
import { source } from "@/lib/source"
import type { SortedResult } from "fumadocs-core/search"
import { createFromSource } from "fumadocs-core/search/server"

const search = createFromSource(source)

export async function GET(request: Request) {
  const response = await search.GET(request)
  const results = (await response.json()) as SortedResult[]
  const query = new URL(request.url).searchParams.get("query") ?? ""
  return Response.json(exactTitleFirst(results, query))
}
