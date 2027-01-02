import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { POST } from "./route"

const search = vi.hoisted(() => vi.fn())
vi.mock("@/lib/docs-search", () => ({ searchDocs: search }))

type GroqRequest = {
  model: string
  messages: { role: string; content: string }[]
  tools?: { function: { name: string } }[]
  tool_choice?: unknown
  reasoning_effort?: string
}

const source = {
  title: "Authentication",
  url: "/docs/reference/authentication",
  content: "An Environment key starts with lin_env_.",
}
const requests: GroqRequest[] = []

function stream(delta: object, finishReason: string) {
  const chunk = (choice: object) =>
    `data: ${JSON.stringify({ id: "1", choices: [{ index: 0, ...choice }] })}\n\n`
  return new Response(
    `${chunk({ delta })}${chunk({ delta: {}, finish_reason: finishReason })}data: [DONE]\n\n`,
    { headers: { "Content-Type": "text/event-stream" } }
  )
}

/** Answers as Groq does: a tool call when one is forced, and a 400 if tools are sent but not allowed. */
function groq(request: GroqRequest) {
  requests.push(request)
  if (request.tools && request.tool_choice === "none")
    return Response.json(
      { error: { message: "Tool choice is none, but model called a tool" } },
      { status: 400 }
    )
  if (!request.tools)
    return stream({ content: "It starts with lin_env_ [1]." }, "stop")
  const call = { name: "searchDocs", arguments: '{"query":"Environment key"}' }
  return stream(
    {
      reasoning: "Search first.",
      tool_calls: [
        { index: 0, id: "call_1", type: "function", function: call },
      ],
    },
    "tool_calls"
  )
}

beforeEach(() => {
  requests.length = 0
  vi.stubEnv("VERCEL", "")
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.invalid")
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test")
  vi.stubEnv("GROQ_API_KEY", "test")
  vi.stubEnv("DOCS_AI_MODEL", "openai/gpt-oss-120b")
  search.mockResolvedValue([source])
  vi.stubGlobal("fetch", (url: string | URL, init: RequestInit) =>
    Promise.resolve(
      String(url).startsWith("https://api.groq.com/")
        ? groq(JSON.parse(init.body as string) as GroqRequest)
        : Response.json({ result: 1 })
    )
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it("searches first, then answers from the results without sending the tool again", async () => {
  const parts = [{ type: "text", text: "What is an Environment key?" }]
  const response = await POST(
    new Request("https://docs.getlinea.app/api/docs-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ id: "1", role: "user", parts }] }),
    })
  )
  const body = await response.text()

  expect(requests).toHaveLength(2)
  expect(requests[0]).toMatchObject({
    model: "openai/gpt-oss-120b",
    tool_choice: { type: "function", function: { name: "searchDocs" } },
    reasoning_effort: "low",
  })
  expect(search.mock.calls[0]?.[0]).toBe("Environment key")
  expect(requests[1]?.tools).toBeUndefined()
  expect(requests[1]?.tool_choice).toBeUndefined()
  expect(requests[1]?.messages.at(-1)).toMatchObject({
    role: "tool",
    content: JSON.stringify([source]),
  })
  expect(body).toContain("It starts with lin_env_ [1].")
  expect(body).not.toContain("temporarily unavailable")
})
