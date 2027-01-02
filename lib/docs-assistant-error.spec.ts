import {
  fetchDocsAssistant,
  getDocsAssistantErrorText,
} from "./docs-assistant-error"
import { afterEach, describe, expect, it, vi } from "vitest"

afterEach(() => vi.unstubAllGlobals())

async function errorTextFor(respond: () => Promise<Response>) {
  vi.stubGlobal("fetch", respond)
  return fetchDocsAssistant("/api/docs-assistant").then(
    () => "no error",
    (error: Error) => getDocsAssistantErrorText(error)
  )
}

describe("docs assistant errors", () => {
  it.each([503, 429])(
    "shows the message of a %s, not its JSON",
    async (status) => {
      const respond = () =>
        Promise.resolve(Response.json({ error: "Try later." }, { status }))
      expect(await errorTextFor(respond)).toBe("Try later.")
    }
  )

  it("does not show an error page", async () => {
    const respond = () =>
      Promise.resolve(new Response("<html>502</html>", { status: 502 }))
    expect(await errorTextFor(respond)).toBe(
      "The docs assistant is temporarily unavailable."
    )
  })

  it("explains a lost connection", async () => {
    const respond = () => Promise.reject(new TypeError("Failed to fetch"))
    expect(await errorTextFor(respond)).toBe(
      "The docs assistant could not be reached. Check your connection."
    )
  })

  it("passes a good response through", async () => {
    const response = new Response("ok")
    vi.stubGlobal("fetch", () => Promise.resolve(response))
    expect(await fetchDocsAssistant("/api/docs-assistant")).toBe(response)
  })
})
