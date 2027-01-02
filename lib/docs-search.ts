import type { DocsSearchResult } from "@/lib/docs-assistant-types"
import {
  type DocsQuery,
  MAX_CHUNKS,
  groupByPage,
  rankDocs,
} from "@/lib/docs-ranking"
import { getPageText, source } from "@/lib/source"
import { Index } from "@upstash/vector"

type DocsVectorMetadata = {
  title: string
  url: string
}

const vectorNamespace = process.env.DOCS_VECTOR_NAMESPACE ?? "linea-docs"

function hasVectorCredentials() {
  const hasUrl = Boolean(process.env.UPSTASH_VECTOR_REST_URL)
  const hasToken = Boolean(process.env.UPSTASH_VECTOR_REST_TOKEN)
  if (hasUrl !== hasToken)
    throw new Error(
      "Set both UPSTASH_VECTOR_REST_URL and UPSTASH_VECTOR_REST_TOKEN."
    )
  return hasUrl && hasToken
}

async function searchVectorDocs(
  { question, previous }: DocsQuery,
  currentPath: string | undefined,
  signal: AbortSignal
) {
  const index = new Index<DocsVectorMetadata>({ signal, retry: { retries: 0 } })
  const matches = await index.namespace(vectorNamespace).query({
    data: previous ? `${previous}\n${question}` : question,
    topK: MAX_CHUNKS * 2,
    includeData: true,
    includeMetadata: true,
  })
  return matches
    .flatMap(({ data, metadata, score }) =>
      data && metadata?.title && metadata.url.startsWith("/docs")
        ? {
            title: metadata.title,
            url: metadata.url,
            content: data,
            relevance: score + (metadata.url === currentPath ? 0.05 : 0),
          }
        : []
    )
    .sort((left, right) => right.relevance - left.relevance)
}

async function searchLocalDocs(
  query: DocsQuery,
  currentPath: string | undefined
) {
  const pages = await Promise.all(
    source.getPages().map(async (page) => ({
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      content: await getPageText(page),
    }))
  )
  return rankDocs(pages, query, currentPath)
}

/** Searches the vector index, or the pages themselves when it is not set up, empty or unreachable. */
export async function searchDocs(
  query: DocsQuery,
  currentPath: string | undefined,
  signal: AbortSignal
): Promise<DocsSearchResult[]> {
  signal.throwIfAborted()
  if (hasVectorCredentials()) {
    try {
      const matches = await searchVectorDocs(
        query,
        currentPath,
        AbortSignal.any([signal, AbortSignal.timeout(5_000)])
      )
      if (matches.length > 0) return groupByPage(matches)
      console.warn(`Ask Linea: the index ${vectorNamespace} has no matches.`)
    } catch (error) {
      signal.throwIfAborted()
      console.error(
        `Ask Linea: the vector search failed. ${(error as Error).message}`
      )
    }
  }
  return groupByPage(await searchLocalDocs(query, currentPath))
}
