"use client"

import { DocsAnswer } from "@/components/docs-answer"
import {
  docsAssistantUnavailable,
  fetchDocsAssistant,
  getDocsAssistantErrorText,
} from "@/lib/docs-assistant-error"
import type {
  DocsAssistantMessage,
  DocsSource,
} from "@/lib/docs-assistant-types"
import { useChat } from "@ai-sdk/react"
import { Dialog } from "@base-ui/react/dialog"
import { DefaultChatTransport, isTextUIPart } from "ai"
import {
  ArrowUp,
  LoaderCircle,
  MessageCircle,
  RotateCcw,
  X,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react"

const suggestions = [
  "Explain this page",
  "What are the security implications?",
  "Show me the execution flow",
]
const MAX_CLIENT_MESSAGES = 11
const transport = new DefaultChatTransport<DocsAssistantMessage>({
  api: "/api/docs-assistant",
  fetch: fetchDocsAssistant,
  prepareSendMessagesRequest: ({ messages, body }) => ({
    body: {
      ...body,
      messages: messages.slice(-MAX_CLIENT_MESSAGES).map((message) => ({
        ...message,
        parts: message.parts.filter(isTextUIPart),
      })),
    },
  }),
})

function getMessageText(message: DocsAssistantMessage) {
  return message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join("")
}

function getMessageSources(message: DocsAssistantMessage) {
  return message.parts.flatMap((part) =>
    part.type === "data-sources" ? part.data : []
  )
}

function SourceLinks({ sources }: { sources: DocsSource[] }) {
  if (sources.length === 0) return null
  return (
    <div className="mt-3 flex flex-col gap-1.5">
      {sources.map((source, index) => (
        <Link
          key={source.url}
          href={source.url}
          className="text-xs text-fd-muted-foreground hover:text-fd-foreground"
        >
          [{index + 1}] {source.title}
        </Link>
      ))}
    </div>
  )
}

export function DocsMobileAskTrigger() {
  return (
    <div className="fixed right-4 bottom-2 z-30 md:hidden">
      <DocsAssistant trigger="floating" />
    </div>
  )
}

export function DocsAssistant({ trigger }: { trigger: "header" | "floating" }) {
  const pathname = usePathname()
  const questionId = useId()
  const threadRef = useRef<HTMLDivElement>(null)
  const requestStartRef = useRef<number | undefined>(undefined)
  const [draft, setDraft] = useState("")
  const [pageTitle, setPageTitle] = useState("Linea documentation")
  const {
    messages,
    sendMessage,
    regenerate,
    status,
    error,
    setMessages,
    clearError,
  } = useChat<DocsAssistantMessage>({ transport })
  const isLoading = status === "submitted" || status === "streaming"
  const lastMessage = messages.at(-1)
  const isUnanswered =
    status === "ready" &&
    lastMessage?.role === "assistant" &&
    !getMessageText(lastMessage)
  const problem = error
    ? getDocsAssistantErrorText(error)
    : isUnanswered && docsAssistantUnavailable
  useEffect(() => {
    setPageTitle(document.title.split(" | ")[0] || "Linea documentation")
  }, [pathname])
  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight })
  }, [messages, status])
  const requestOptions = {
    body: { currentPath: pathname.startsWith("/docs") ? pathname : undefined },
  }
  async function askDocs(nextQuestion: string) {
    const text = nextQuestion.trim()
    if (!text || isLoading) return
    setDraft("")
    // A new question replaces the one that failed, so questions and answers keep alternating.
    const start = problem ? requestStartRef.current : messages.length
    setMessages((current) => current.slice(0, start))
    clearError()
    requestStartRef.current = start
    await sendMessage({ text }, requestOptions)
  }
  function tryAgain() {
    threadRef.current?.focus()
    void regenerate(requestOptions)
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void askDocs(draft)
  }
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return
    event.preventDefault()
    void askDocs(draft)
  }
  function resetChat() {
    setMessages([])
    setDraft("")
    clearError()
  }
  return (
    <Dialog.Root modal="trap-focus">
      <Dialog.Trigger
        className={`btn btn-line ${trigger === "header" ? "" : "btn-icon size-11! shadow-lg"}`}
      >
        <MessageCircle aria-hidden="true" />
        <span className={trigger === "header" ? "" : "sr-only"}>Ask Linea</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/20 backdrop-blur-xs transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          data-docs-chat=""
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-fd-border bg-fd-popover text-fd-popover-foreground shadow-2xl transition duration-200 data-ending-style:translate-x-12 data-ending-style:opacity-0 data-starting-style:translate-x-12 data-starting-style:opacity-0"
        >
          <header className="flex h-12 items-center gap-3 border-b border-fd-border px-4">
            <div className="flex min-w-0 flex-1 items-baseline gap-2">
              <Dialog.Title className="font-display shrink-0 text-sm font-semibold tracking-tight">
                Ask Linea
              </Dialog.Title>
              <Dialog.Description className="truncate text-xs text-fd-muted-foreground">
                {pageTitle}
              </Dialog.Description>
            </div>
            <div className="flex items-center gap-1">
              {(messages.length > 0 || problem) && (
                <button
                  type="button"
                  onClick={resetChat}
                  className="cursor-pointer rounded-md p-2 hover:bg-fd-accent focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:outline-none"
                >
                  <RotateCcw className="size-4" />
                  <span className="sr-only">Start a new chat</span>
                </button>
              )}
              <Dialog.Close className="cursor-pointer rounded-md p-2 hover:bg-fd-accent focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:outline-none">
                <X className="size-4" />
                <span className="sr-only">Close chat</span>
              </Dialog.Close>
            </div>
          </header>
          <div
            ref={threadRef}
            tabIndex={-1}
            aria-live="polite"
            className="flex-1 overflow-y-auto px-5 py-4 outline-none"
          >
            {messages.length === 0 && !isLoading && !problem && (
              <div>
                <div className="flex flex-col gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void askDocs(suggestion)}
                      className="cursor-pointer rounded-md border border-fd-border px-3 py-2.5 text-left text-sm transition-colors hover:bg-fd-accent"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-col gap-4">
              {messages.map((message) => {
                const text = getMessageText(message)
                const sources = getMessageSources(message)
                if (message.role === "user")
                  return (
                    <p
                      key={message.id}
                      className="ms-8 rounded-md bg-fd-secondary px-3 py-2 text-sm leading-6 text-fd-secondary-foreground"
                    >
                      {text}
                    </p>
                  )
                if (!text) return null
                return (
                  <div key={message.id}>
                    <DocsAnswer
                      text={text}
                      sources={sources}
                      isStreaming={isLoading && message === lastMessage}
                    />
                    <SourceLinks sources={sources} />
                  </div>
                )
              })}
              {isLoading && (
                <div className="flex items-center gap-2 text-sm text-fd-muted-foreground">
                  <LoaderCircle className="size-4 animate-spin" />
                  {status === "submitted"
                    ? "Searching the docs..."
                    : "Writing..."}
                </div>
              )}
              {problem && (
                <div className="flex flex-col items-start gap-3">
                  <p className="text-sm leading-6 text-fd-muted-foreground">
                    {problem}
                  </p>
                  <button
                    type="button"
                    onClick={tryAgain}
                    className="btn btn-line"
                  >
                    <RotateCcw aria-hidden="true" />
                    Try again
                  </button>
                </div>
              )}
            </div>
          </div>
          <form
            onSubmit={handleSubmit}
            className="border-t border-fd-border px-3 py-2.5"
          >
            <label htmlFor={questionId} className="sr-only">
              Message
            </label>
            <div className="input-frame flex items-end gap-1.5 rounded-md bg-fd-background p-1.5">
              <textarea
                id={questionId}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about this page..."
                rows={2}
                maxLength={500}
                className="min-h-10 flex-1 resize-none bg-transparent px-2 py-1 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim() || isLoading}
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md bg-fd-primary text-fd-primary-foreground disabled:cursor-not-allowed disabled:bg-fd-muted disabled:text-fd-muted-foreground"
              >
                {isLoading ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <ArrowUp className="size-4" />
                )}
                <span className="sr-only">Send</span>
              </button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
