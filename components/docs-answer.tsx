import { CodeFrame } from "@/components/code-frame"
import { ScrollingTable } from "@/components/scrolling-table"
import { finishMarkdown, remarkSources, safeUrl } from "@/lib/docs-answer"
import type { DocsSource } from "@/lib/docs-assistant-types"
import Link from "next/link"
import { type ComponentProps, type ReactElement, isValidElement } from "react"
import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

function AnswerCode({ children }: ComponentProps<"pre">) {
  const code = isValidElement(children)
    ? (children as ReactElement<ComponentProps<"code">>)
    : undefined
  const language = /language-(\S+)/.exec(code?.props.className ?? "")?.[1]
  return (
    <CodeFrame data-language={language}>
      <code>{code?.props.children ?? children}</code>
    </CodeFrame>
  )
}

const components: Components = {
  pre: ({ children }) => <AnswerCode>{children}</AnswerCode>,
  table: ({ children }) => <ScrollingTable>{children}</ScrollingTable>,
  a: ({ href, title, className, children, ...props }) => {
    if (!href) return children
    return (
      <Link
        href={href}
        title={title}
        className={className}
        aria-label={props["aria-label"]}
      >
        {children}
      </Link>
    )
  },
}

/** An answer in the style of the docs. It is untrusted text: HTML is not rendered and images are not loaded. */
export function DocsAnswer({
  text,
  sources,
  isStreaming,
}: {
  text: string
  sources: DocsSource[]
  isStreaming: boolean
}) {
  return (
    <div className="answer prose">
      <Markdown
        remarkPlugins={[remarkGfm, [remarkSources, { sources }]]}
        urlTransform={(url) => safeUrl(url)}
        disallowedElements={["img"]}
        skipHtml
        components={components}
      >
        {isStreaming ? finishMarkdown(text) : text}
      </Markdown>
    </div>
  )
}
