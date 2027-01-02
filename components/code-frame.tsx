"use client"

import { Check, Copy } from "lucide-react"
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

const languages: Record<string, string> = {
  bash: "Shell",
  sh: "Shell",
  shell: "Shell",
  json: "JSON",
  js: "JavaScript",
  ts: "TypeScript",
  tsx: "TypeScript",
  mdx: "MDX",
  plaintext: "Text",
  text: "Text",
}

export function CopyCode({ read }: { read: () => string }) {
  const [isCopied, setCopied] = useState(false)
  useEffect(() => {
    if (!isCopied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [isCopied])
  return (
    <button
      type="button"
      data-copied={isCopied}
      aria-label="Copy"
      data-tip={isCopied ? "Copied" : "Copy"}
      className="code-copy"
      onClick={() => {
        void navigator.clipboard.writeText(read()).then(() => setCopied(true))
      }}
    >
      {isCopied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite" className="sr-only">
        {isCopied && "Copied"}
      </span>
    </button>
  )
}

type CodeFrameProps = Omit<ComponentProps<"pre">, "title"> & {
  title?: string
  icon?: unknown
  "data-language"?: string
}

/** A code block: its file name if it has one, its language, and a copy button. Long lines scroll inside. */
export function CodeFrame({
  title,
  "data-language": language = "text",
  children,
  className = "",
}: CodeFrameProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const label = languages[language] ?? language
  return (
    <figure className={`code not-prose ${className}`}>
      <div className="code-bar">
        <figcaption className="code-name">{title ?? label}</figcaption>
        <CopyCode read={() => scrollRef.current?.innerText ?? ""} />
      </div>
      <div
        ref={scrollRef}
        role="group"
        aria-label={`${title ?? label} code`}
        tabIndex={0}
        className="code-scroll"
      >
        <pre>{children}</pre>
      </div>
    </figure>
  )
}

const choiceEvent = "docs-code-choice"

function subscribe(onChange: () => void) {
  window.addEventListener(choiceEvent, onChange)
  return () => window.removeEventListener(choiceEvent, onChange)
}

/** Blocks that say the same thing in other words. The choice is kept under `remember` for the next page. */
export function CodeTabs({
  title,
  tabs,
  remember,
  className = "",
}: {
  title?: string
  tabs: { label: string; language: string; code: ReactNode }[]
  remember: string
  className?: string
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const key = `docs-code-${remember}`
  const stored = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    () => null
  )
  const active = tabs.find(({ label }) => label === stored) ?? tabs[0]
  const choose = (label: string) => {
    localStorage.setItem(key, label)
    window.dispatchEvent(new Event(choiceEvent))
  }
  return (
    <figure className={`code not-prose ${className}`}>
      <div className="code-bar">
        {title && <figcaption className="code-name">{title}</figcaption>}
        <div
          role="tablist"
          aria-label={title}
          className="code-tabs"
          onKeyDown={(event) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
            if (!step) return
            const index = tabs.indexOf(active) + step
            const next = tabs[(index + tabs.length) % tabs.length]
            choose(next.label)
            event.currentTarget
              .querySelectorAll("button")
              [tabs.indexOf(next)].focus()
          }}
        >
          {tabs.map(({ label }) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={label === active.label}
              tabIndex={label === active.label ? 0 : -1}
              onClick={() => choose(label)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className={title ? "ms-auto" : "code-language"}>
          {!title && (languages[active.language] ?? active.language)}
        </span>
        <CopyCode read={() => scrollRef.current?.innerText ?? ""} />
      </div>
      <div
        ref={scrollRef}
        role="tabpanel"
        aria-label={active.label}
        tabIndex={0}
        className="code-scroll"
      >
        <pre>{active.code}</pre>
      </div>
    </figure>
  )
}
