import { DocsAnswer } from "./docs-answer"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

const sources = [
  { title: "Authentication", url: "/docs/reference/authentication" },
  { title: "Examples", url: "/docs/examples" },
]
const render = (text: string, isStreaming = false) =>
  renderToStaticMarkup(
    <DocsAnswer text={text} sources={sources} isStreaming={isStreaming} />
  )
const textOf = (html: string) => html.replace(/<[^>]*>/g, "")
const citation = (number: number) => {
  const { title, url } = sources[number - 1]
  return `<a title="${title}" class="citation" aria-label="Source ${number}: ${title}" href="${url}">${number}</a>`
}

describe("an Ask Linea answer", () => {
  it("renders Markdown", () => {
    const html = render(
      "A **key** and `code`.\n\n- one\n- two\n\n| A | B |\n| - | - |\n| 1 | x<br>y |\n\n```ts\nconst a = list[1]\n```"
    )
    expect(html).toContain("<strong>key</strong>")
    expect(html).toContain("<code>code</code>")
    expect(html).toContain("<li>one</li>")
    expect(html).toMatch(
      /role="group" aria-label="Table" tabindex="0".*<table>/
    )
    expect(html).toMatch(/x<br\/?>\s*y/)
    expect(html).toContain("TypeScript")
    expect(html).toContain("const a = list[1]")
  })

  it("links source numbers in both formats", () => {
    expect(render("One [1][2].")).toContain(`${citation(1)}${citation(2)}.`)
    expect(render("One [1, 2].")).toContain(`${citation(1)}${citation(2)}.`)
    expect(render("One【2†L1-L13】.")).toContain(`One${citation(2)}.`)
  })

  it("shows a source once when its marker repeats", () => {
    expect(render("One【1†L1-L9】【1†L11-L18】.")).toBe(render("One[1]."))
  })

  it("removes markers that match no source", () => {
    expect(textOf(render("One [7]. Two【9†L1】. Three【source】."))).toBe(
      "One. Two. Three."
    )
  })

  it("turns the path of a source into a link with its title", () => {
    const link = '<a href="/docs/examples">Examples</a>'
    expect(render("See `/docs/examples`.")).toContain(`See ${link}.`)
    expect(render("See /docs/examples.")).toContain(`See ${link}.`)
    expect(render("See `/v1/executions`.")).toContain(
      "<code>/v1/executions</code>"
    )
    expect(render("See [the list](/docs/examples).")).toContain(
      '<a href="/docs/examples">the list</a>'
    )
  })

  it("does not render HTML or load images", () => {
    const html = render(
      '<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\nHi <b onclick="x()">there</b>\n\n![pixel](https://evil.example/p.png)'
    )
    expect(html).not.toMatch(/<(script|img|b)\b|onerror|onclick|evil/)
    expect(textOf(html)).toContain("Hi there")
  })

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "java&#115;cript:alert(1)",
    "data:text/html,x",
    "vbscript:x",
    "//evil.example",
    "file:///etc/passwd",
  ])("keeps the words but not the link for %s", (url) => {
    const html = render(`[click](<${url}>)`)
    expect(html).not.toContain("href")
    expect(textOf(html)).toBe("click")
  })

  it("keeps web and email links", () => {
    for (const url of ["https://a.example/b", "mailto:a@example.com"])
      expect(render(`[x](${url})`)).toContain(`href="${url}"`)
  })

  it("never shows half-written Markdown while it streams", () => {
    const answer =
      "**Bold** and `code` with a [link](/docs/examples)【1†L1-L3】.\n\n| A | B |\n| --- | --- |\n| **1** | `2` [2] |\n\n- **one** [1]\n- two\n\nEnd."
    for (let length = 1; length <= answer.length; length++) {
      const text = textOf(render(answer.slice(0, length), true))
      expect(text, answer.slice(0, length)).not.toMatch(
        /\*|`|[[\]|【】†]|\/docs/
      )
    }
    expect(render(answer, true)).toBe(render(answer))
  })
})
