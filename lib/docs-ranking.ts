import { chunkDocument } from "@/lib/docs-chunks"
import { apiUrl } from "@/lib/openapi"
import type { DocsSearchResult } from "@/lib/docs-assistant-types"

const MAX_RESULTS = 4
/** At most this many pieces of about 1,400 characters go to the model with one question. */
export const MAX_CHUNKS = 6
const ignoredTerms = new Set(
  "about and any are can does explain for from get have how into linea page show that the this use what when where which with work you your".split(
    " "
  )
)

/** A question and the one the reader asked before it. */
export type DocsQuery = { question: string; previous?: string }

type Chunk = DocsSearchResult
type Page = Chunk & { description?: string }

/** Joins the best pieces of each page, best page first. Two a page leave room for other pages. */
export function groupByPage(chunks: Chunk[]) {
  const pages = new Map<string, Chunk[]>()
  let count = 0
  for (const chunk of chunks) {
    const page = pages.get(chunk.url) ?? []
    if (page.length === 2 || (page.length === 0 && pages.size === MAX_RESULTS))
      continue
    pages.set(chunk.url, [...page, chunk])
    if (++count === MAX_CHUNKS) break
  }
  return [...pages.values()].map((page): DocsSearchResult => ({
    title: page[0].title.slice(0, 200),
    url: page[0].url,
    content: page.map(({ content }) => content).join("\n\n"),
  }))
}

function getSearchTerms(query: string) {
  const words = query.toLowerCase().match(/[a-z0-9-]+/g) ?? []
  const terms = words.flatMap((word, index) => {
    const next = words[index + 1]
    return [
      ...(word.length > 2 && !ignoredTerms.has(word) ? [word] : []),
      // A pair such as "environment key" says more than its two words.
      ...(next && !ignoredTerms.has(word) && !ignoredTerms.has(next)
        ? [`${word} ${next}`]
        : []),
    ]
  })
  return [...new Set(terms.map((term) => term.replace(/(?<=\w{3})s$/, "")))]
}

/**
 * Finds the pieces that hold the rarest words of the question. A word in the title counts most.
 * Words of the question before it count half, so "How do I revoke one?" still finds its subject.
 */
export function rankDocs(
  pages: Page[],
  { question, previous = "" }: DocsQuery,
  currentPath: string | undefined
) {
  const searchable = pages.map((page) => ({
    ...page,
    titleText: page.title.toLowerCase(),
    all: `${page.title} ${page.description ?? ""} ${page.content}`.toLowerCase(),
  }))
  const asked = getSearchTerms(question)
  const terms = [...new Set([...asked, ...getSearchTerms(previous)])].map(
    (term) => {
      const found = searchable.filter(({ all }) => all.includes(term)).length
      const share = asked.includes(term) ? 1 : 0.5
      return { term, weight: share * Math.log(1 + pages.length / (found + 1)) }
    }
  )
  const score = (text: string) =>
    terms.reduce((total, { term, weight }) => {
      const count = Math.min(text.split(term).length - 1, 5)
      return total + (count > 0 ? weight * (1 + (count - 1) / 4) : 0)
    }, 0)
  return searchable
    .flatMap(({ title, titleText, url, description = "", content }) => {
      const pageScore =
        2 * score(titleText) +
        score(description.toLowerCase()) +
        (url === currentPath ? 2 : 0)
      return chunkDocument(content).map((chunk) => ({
        title,
        url,
        content: chunk,
        // Operation pages repeat each other's words, so a page that explains goes first.
        relevance:
          (pageScore + score(chunk.toLowerCase())) *
          (url.startsWith(`${apiUrl}/`) ? 0.6 : 1),
      }))
    })
    .filter(({ relevance }) => relevance > 0)
    .sort((left, right) => right.relevance - left.relevance)
}
