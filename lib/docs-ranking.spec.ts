import { expandComponents, operationMarkdown } from "@/lib/api-markdown"
import { groupByPage, rankDocs } from "@/lib/docs-ranking"
import { operations } from "@/lib/openapi"
import { readdirSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const content = new URL("../content/docs/", import.meta.url)
const field = (text: string, name: string) =>
  new RegExp(`^${name}: (.*)$`, "m").exec(text)?.[1] ?? ""
const pages = [
  ...readdirSync(fileURLToPath(content), { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const text = readFileSync(new URL(file, content), "utf8")
      return {
        title: field(text, "title"),
        description: field(text, "description"),
        url: `/docs/${file}`.replace(/(\/index)?\.mdx$/, ""),
        content: expandComponents(text.replace(/^---[\s\S]*?\n---\s*/, "")),
      }
    }),
  ...operations.map((operation) => ({
    title: operation.id,
    description: operation.summary,
    url: operation.url,
    content: operationMarkdown(operation),
  })),
]
const search = (question: string, previous?: string, currentPath?: string) =>
  groupByPage(rankDocs(pages, { question, previous }, currentPath))

describe("the search behind Ask Linea", () => {
  it.each([
    ["How do I set up approvals?", "guides/set-up-approvals"],
    ["What is an Environment?", "explanation/environments"],
    ["What is an Environment key?", "explanation/trust-boundaries"],
    ["Which examples can I run without an account?", "examples"],
    ["How do I verify a webhook signature?", "examples/webhooks"],
    ["Which error codes can I get?", "reference/errors"],
    ["How do I run my first agent?", "getting-started"],
    ["How do I add a connector?", "guides/add-a-connector"],
    ["What are the rate limits?", "reference/conventions"],
    ["How do I install the SDK?", "reference/sdk"],
    ["How do users sign in?", "examples/user-sign-in"],
    ["Show me the execution flow", "explanation/executions"],
    [
      "What does startEnvironmentExecution return?",
      "reference/api/startEnvironmentExecution",
    ],
  ])("finds the page for: %s", (question, page) => {
    expect(search(question).map(({ url }) => url)).toContain(`/docs/${page}`)
  })

  it.each([
    [
      "How do I set up approvals?",
      "Who can decide them?",
      "explanation/approvals",
    ],
    [
      "How do I verify a webhook signature?",
      "Show me the code",
      "examples/webhooks",
    ],
    [
      "How do I start an execution?",
      "Can I cancel it?",
      "reference/api/cancelEnvironmentExecution",
    ],
    [
      "How do I set up approvals?",
      "Which error codes can I get?",
      "reference/errors",
    ],
  ])("after %s it finds the page for: %s", (previous, question, page) => {
    expect(search(question, previous).map(({ url }) => url)).toContain(
      `/docs/${page}`
    )
  })

  it("includes the page the reader is on", () => {
    const path = "/docs/guides/call-the-api"
    expect(search("Explain this page", undefined, path)[0]?.url).toBe(path)
  })

  it("keeps what goes to the model small", () => {
    for (const { title } of pages)
      expect(
        search(title).reduce((size, page) => size + page.content.length, 0)
      ).toBeLessThan(9_000)
  })
})
