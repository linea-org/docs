import type { UIMessage } from "ai"

export type DocsSource = {
  title: string
  url: string
}

export type DocsSearchResult = DocsSource & {
  content: string
}

/** The pages an answer is written from. Source 1 in the text is the first of them. */
export type DocsAssistantMessage = UIMessage<unknown, { sources: DocsSource[] }>
