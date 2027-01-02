import { CodeFrame } from "@/components/code-frame"
import { codeThemes } from "@/lib/code-themes"
import { highlight } from "fumadocs-core/highlight"
import { Fragment } from "react"

/** The coloured words of a piece of code, without the block around them. */
export function highlightCode(code: string, language: string) {
  return highlight(code, {
    lang: language,
    themes: codeThemes,
    defaultColor: false,
    components: {
      pre: ({ children }) => <Fragment>{children}</Fragment>,
    },
  })
}

export async function Code({
  code,
  language,
  title,
  className,
}: {
  code: string
  language: string
  title?: string
  className?: string
}) {
  return (
    <CodeFrame data-language={language} title={title} className={className}>
      {await highlightCode(code, language)}
    </CodeFrame>
  )
}
