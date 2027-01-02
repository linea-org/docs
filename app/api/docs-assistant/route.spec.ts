import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { POST } from "./route"

const mocks = vi.hoisted(() => ({ search: vi.fn(), provider: vi.fn() }))
vi.mock("@/lib/docs-search", () => ({ searchDocs: mocks.search }))

const message = {
  id: "1",
  role: "user",
  parts: [{ type: "text", text: "What is Linea?" }],
}
const request = (body: unknown) =>
  new Request("https://docs.linea.dev/api/docs-assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

type GroqRequest = {
  model: string
  messages: { role: string; content: string }[]
}

const source = {
  title: "Authentication",
  url: "/docs/reference/authentication",
  content: "An Environment key starts with lin_env_.",
}
const isProvider = (url: unknown) =>
  String(url).startsWith("https://api.groq.com/")

function streamed(choices: object[], ending = "data: [DONE]\n\n") {
  const events = choices.map(
    (choice) =>
      `data: ${JSON.stringify({ id: "1", choices: [{ index: 0, ...choice }] })}\n\n`
  )
  return new Response(events.join("") + ending, {
    headers: { "Content-Type": "text/event-stream" },
  })
}

const refused = (status: number, error: object, headers = {}) =>
  Response.json({ error }, { status, headers })

/** Redis allows the question, and the model answers with whatever `mocks.provider` returns. */
function stubFetch(redis: () => Promise<Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: unknown, init: RequestInit) =>
      isProvider(url)
        ? Promise.resolve(
            mocks.provider(JSON.parse(init.body as string)) as Response
          )
        : redis()
    )
  )
}

beforeEach(() => {
  vi.stubEnv("VERCEL", "")
  vi.stubEnv("DOCS_ASSISTANT_TRUST_PROXY", "0")
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://test.invalid")
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test")
  vi.stubEnv("GROQ_API_KEY", "test")
  vi.stubEnv("DOCS_AI_MODEL", "openai/gpt-oss-120b")
  stubFetch(() => Promise.resolve(Response.json({ result: 1 })))
  mocks.provider.mockImplementation(() =>
    streamed([
      { delta: { reasoning: "Thinking." } },
      { delta: { content: "It starts with lin_env_ [1]." } },
      { delta: {}, finish_reason: "stop" },
    ])
  )
  mocks.search.mockResolvedValue([source])
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe("docs assistant cost boundary", () => {
  it.each([
    {
      messages: [
        { ...message, parts: [{ type: "file", url: "https://example.com" }] },
      ],
    },
    { messages: [message], padding: "x".repeat(48_000) },
  ])("rejects unsafe input before storage or provider access", async (body) => {
    expect((await POST(request(body))).status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
    expect(mocks.provider).not.toHaveBeenCalled()
  })
  it("fails closed without budget storage", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "")
    expect((await POST(request({ messages: [message] }))).status).toBe(503)
    expect(mocks.provider).not.toHaveBeenCalled()
  })
  it.each([0, "invalid"])(
    "rejects exhausted or malformed storage responses",
    async (result) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.resolve(Response.json({ result })))
      )
      expect((await POST(request({ messages: [message] }))).status).toBe(
        result === 0 ? 429 : 503
      )
      expect(mocks.provider).not.toHaveBeenCalled()
    }
  )
  it("bounds unavailable storage latency before any provider access", async () => {
    vi.stubGlobal(
      "fetch",
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener(
            "abort",
            () => reject(new Error("Budget storage timed out")),
            { once: true }
          )
        })
    )
    const start = performance.now()
    expect((await POST(request({ messages: [message] }))).status).toBe(503)
    expect(performance.now() - start).toBeLessThan(3_000)
    expect(mocks.provider).not.toHaveBeenCalled()
  })
})

describe("docs assistant answers", () => {
  const ask = (...texts: string[]) =>
    POST(
      request({
        currentPath: "/docs/guides/call-the-api",
        messages: texts.map((text, index) => ({
          id: String(index),
          role: index % 2 === 0 ? "user" : "assistant",
          parts: [{ type: "text", text }],
        })),
      })
    ).then((response) => response.text())

  it("searches once, then calls the model once without any tool", async () => {
    const body = await ask("What is an Environment key?")
    expect(mocks.search).toHaveBeenCalledTimes(1)
    expect(mocks.search.mock.calls[0]?.slice(0, 2)).toEqual([
      { question: "What is an Environment key?", previous: undefined },
      "/docs/guides/call-the-api",
    ])
    expect(mocks.provider).toHaveBeenCalledTimes(1)
    const sent = mocks.provider.mock.calls[0]?.[0] as GroqRequest
    expect(sent).toMatchObject({
      model: "openai/gpt-oss-120b",
      max_tokens: 900,
      reasoning_effort: "low",
    })
    expect(sent).not.toHaveProperty("tools")
    expect(sent).not.toHaveProperty("tool_choice")
    expect(sent.messages.at(-1)?.content).toContain(source.content)
    expect(sent.messages.at(-1)?.content).toContain(
      "The reader is on /docs/guides/call-the-api."
    )
    expect(body).toContain("It starts with lin_env_ [1].")
    expect(body).toContain(
      `"data":[{"title":"${source.title}","url":"${source.url}"}]`
    )
    expect(body).not.toContain(source.content)
    expect(body).not.toContain("Thinking.")
  })

  it("sends the earlier messages, and searches with the question before too", async () => {
    await ask("How do I set up approvals?", "Like this.", "Who decides them?")
    expect(mocks.search.mock.calls[0]?.[0]).toEqual({
      question: "Who decides them?",
      previous: "How do I set up approvals?",
    })
    const sent = mocks.provider.mock.calls[0]?.[0] as GroqRequest
    expect(sent.messages.map(({ role }) => role)).toEqual([
      "system",
      "user",
      "assistant",
      "user",
    ])
  })

  it.each([
    [
      "a rate limit",
      () =>
        refused(
          429,
          {
            message: "Limit reached for org_1",
            type: "tokens",
            code: "rate_limit_exceeded",
          },
          { "retry-after": "7" }
        ),
      "Ask Linea is busy right now. Try again in a minute.",
      { status: 429, code: "rate_limit_exceeded", retryAfter: "7" },
    ],
    [
      "a refused call",
      () =>
        refused(400, {
          message: "Tool choice is none, but model called a tool",
          type: "invalid_request_error",
          code: "tool_use_failed",
          failed_generation: "secret question",
        }),
      "The docs assistant is temporarily unavailable.",
      { status: 400, code: "tool_use_failed", type: "invalid_request_error" },
    ],
    [
      "an error halfway through the answer",
      () =>
        streamed(
          [{ delta: { content: "An Environment" } }],
          `data: ${JSON.stringify({ error: { message: "secret question", type: "server_error" } })}\n\n`
        ),
      "The docs assistant is temporarily unavailable.",
      { status: 500, type: "server_error" },
    ],
    [
      "a connection that breaks halfway",
      () =>
        new Response(
          new ReadableStream({
            pull: (controller) => controller.error(new TypeError("terminated")),
          }),
          { headers: { "Content-Type": "text/event-stream" } }
        ),
      "The docs assistant is temporarily unavailable.",
      {},
    ],
  ])(
    "explains %s and logs only its codes",
    async (_name, reply, shown, logged) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined)
      mocks.provider.mockImplementation(reply)
      expect(await ask("secret question")).toContain(`"errorText":"${shown}"`)
      expect(log).toHaveBeenCalledTimes(1)
      expect(JSON.parse(String(log.mock.calls[0]?.[1]))).toMatchObject(logged)
      const everything = JSON.stringify(log.mock.calls)
      expect(everything).not.toMatch(/secret question|lin_env_|org_1|Bearer/)
    }
  )
})
