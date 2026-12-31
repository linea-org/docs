// Next's test helper needs the globals this sets up, so it has to come first.
import "next/dist/server/node-environment-baseline"
import { unstable_getResponseFromNextConfig as respond } from "next/experimental/testing/server"
import { describe, expect, it } from "vitest"

import nextConfig from "../next.config.mjs"

describe("response headers", () => {
  it.each([
    "/",
    "/docs/getting-started",
    "/docs/getting-started.md",
    "/api/search",
  ])("are set on %s", async (path) => {
    const { headers } = await respond({
      url: `https://docs.example.com${path}`,
      nextConfig,
    })

    expect(headers.get("content-security-policy")).toBe(
      "frame-ancestors 'none'"
    )
    expect(headers.get("x-frame-options")).toBe("DENY")
    expect(headers.get("x-content-type-options")).toBe("nosniff")
  })
})
