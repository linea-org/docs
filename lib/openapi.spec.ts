import { expandComponents, operationMarkdown } from "@/lib/api-markdown"
import { getOperation, openapiCommit, operations } from "@/lib/openapi"
import document from "@/openapi/openapi.json"
import { readdirSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const content = new URL("../content/docs/", import.meta.url)
const pages = readdirSync(fileURLToPath(content), { recursive: true })
  .map(String)
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => ({ file, text: readFileSync(new URL(file, content), "utf8") }))

describe("the API reference", () => {
  it("has every operation in the document once", () => {
    const ids = Object.values(document.paths)
      .flatMap((verbs) =>
        Object.values(verbs as Record<string, { operationId: string }>)
      )
      .map(({ operationId }) => operationId)

    expect(operations.map(({ id }) => id).sort()).toEqual(ids.sort())
  })

  it("lists every operation in the Markdown version of the page", () => {
    const api = pages.find(({ file }) => file === "reference/api.mdx")!
    const markdown = expandComponents(api.text)

    expect(
      operations.filter(({ url }) => !markdown.includes(`(${url})`))
    ).toEqual([])
    expect(markdown).toContain(`${operations.length} operations`)
    expect(markdown).toContain(openapiCommit)
    expect(markdown).not.toMatch(/<\/?(Operation|HostedApi)/)
  })

  it("leaves no operation count written by hand", () => {
    const counted = pages
      .filter(({ text }) => /\b\d+ (registered )?operations\b/.test(text))
      .map(({ file }) => file)

    expect(counted).toEqual([])
  })

  it("describes an operation from the document", () => {
    const operation = getOperation("startEnvironmentExecution")!

    expect(operation).toMatchObject({
      method: "POST",
      path: "/v1/environments/{environmentId}/executions",
      credential: "Environment key",
      scopes: ["executions:start"],
    })
    expect(operation.body?.variants.map(({ title }) => title)).toEqual([
      "Start of a Workflow",
      "Start of an Agent",
    ])
    expect(operationMarkdown(operation)).toContain("`idempotency_conflict`")
  })
})
