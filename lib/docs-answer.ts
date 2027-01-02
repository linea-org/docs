import type { DocsSource } from "@/lib/docs-assistant-types"
import { siteUrl } from "@/lib/shared"

/** The part of a Markdown tree that the plugin below reads and writes. */
type MarkdownNode = {
  type: string
  value?: string
  url?: string
  title?: string
  children?: MarkdownNode[]
  data?: { hProperties: Record<string, string> }
}

// [1] and [1, 2] as asked for, 【1†L1-L13】 as gpt-oss writes it, and the path of a page.
const marker =
  / ?\[(\d+(?:\s*,\s*\d+)*)\](?!\()| ?【([^】]*)】|(\/docs(?:\/[\w.-]*\w)*(?:#[\w-]+)?)/g
const literal = new Set(["link", "linkReference", "definition", "code", "html"])

function pageLink(path: string, sources: DocsSource[]): MarkdownNode | null {
  const source = sources.find(({ url }) => url === path.split("#")[0])
  return source
    ? {
        type: "link",
        url: path,
        children: [{ type: "text", value: source.title }],
      }
    : null
}

function splitText(text: string, sources: DocsSource[]) {
  const nodes: MarkdownNode[] = []
  let end = 0
  let last: number | undefined
  for (const match of text.matchAll(marker)) {
    const [whole, numbers, own, path] = match
    const between = text.slice(end, match.index)
    if (path) {
      const link = pageLink(path, sources)
      if (!link) continue
      nodes.push({ type: "text", value: between }, link)
    } else {
      if (between.trim()) last = undefined
      nodes.push({ type: "text", value: between })
      const cited = numbers ?? /^\d+/.exec(own)?.[0] ?? ""
      for (const number of cited.split(",").map(Number)) {
        if (!(number - 1 in sources) || number === last) continue
        const { title, url } = sources[number - 1]
        nodes.push({
          type: "link",
          url,
          title,
          children: [{ type: "text", value: String(number) }],
          data: {
            hProperties: {
              className: "citation",
              "aria-label": `Source ${number}: ${title}`,
            },
          },
        })
        last = number
      }
    }
    end = match.index + whole.length
  }
  return [...nodes, { type: "text", value: text.slice(end) }].filter(
    (node) => node.type !== "text" || node.value
  )
}

/** Turns source numbers and page paths into links, and removes numbers that match no source. */
export function remarkSources({ sources }: { sources: DocsSource[] }) {
  const visit = (node: MarkdownNode) => {
    node.children = node.children?.flatMap((child) => {
      if (child.type === "text") return splitText(child.value ?? "", sources)
      if (child.type === "inlineCode")
        return pageLink(child.value ?? "", sources) ?? child
      // The one tag models use in table cells. All other HTML is left out.
      if (child.type === "html" && /^<br\s*\/?>$/i.test(child.value ?? ""))
        return { type: "break" }
      if (!literal.has(child.type)) visit(child)
      return child
    })
  }
  return visit
}

/** Keeps links to web pages, email and this site. An answer could hold anything, so the rest is dropped. */
export function safeUrl(url: string) {
  if (!/^(https?:\/\/|mailto:|\/(?![/\\]))/i.test(url)) return undefined
  return URL.canParse(url, siteUrl) ? url : undefined
}

/** Closes or holds back what the model has only half written, so no stray Markdown flashes by. */
export function finishMarkdown(text: string) {
  if ((text.match(/^\s*```/gm)?.length ?? 0) % 2 === 1) return text
  const start = text.lastIndexOf("\n\n") + 1
  let block = text
    .slice(start)
    .replace(/(?:【[^】]*|\[[^\]\n]*(?:\](?:\([^)\n]*)?)?|`{1,2}|\*+)$/, "")
  const isTable = /^\s*\|/.test(block)
  if (isTable && !/^\s*\|.*\n\s*\|[\s:|-]*-[\s:|-]*\|\s*\n/.test(block))
    block = ""
  const count = (part: string) => block.split(part).length - 1
  if (count("`") % 2 === 1) block += "`"
  if (count("**") % 2 === 1) block = `${block.trimEnd()}**`
  return text.slice(0, start) + block
}
