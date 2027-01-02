import { operations } from "@/lib/openapi"
import { execFile } from "node:child_process"
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

type Chunk = {
  id: string
  data: string
  metadata: { title: string; url: string }
}

const root = fileURLToPath(new URL("..", import.meta.url))
const requests: { url?: string; token?: string; chunks: Chunk[] }[] = []
let reply = { status: 200, body: { result: "Success" } as object }
let folder: string

/** Stands in for Upstash Vector. */
const server = createServer((request, response) => {
  let body = ""
  request.on("data", (part: Buffer) => (body += part.toString()))
  request.on("end", () => {
    requests.push({
      url: request.url,
      token: request.headers.authorization,
      chunks: JSON.parse(body) as Chunk[],
    })
    response.writeHead(reply.status, { "Content-Type": "application/json" })
    response.end(JSON.stringify(reply.body))
  })
})

beforeEach(async () => {
  requests.length = 0
  reply = { status: 200, body: { result: "Success" } }
  folder = mkdtempSync(join(tmpdir(), "ingest-"))
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
})
afterEach(async () => {
  rmSync(folder, { recursive: true })
  await new Promise((done) => server.close(done))
})

const url = () =>
  `http://127.0.0.1:${(server.address() as AddressInfo).port.toString()}`

/** Runs the command as `pnpm ingest` does, in a folder that has only the given `.env`. */
function ingest(dotenv: string, env: Record<string, string> = {}) {
  writeFileSync(join(folder, ".env"), dotenv)
  const { PATH, HOME } = process.env
  return new Promise<{ failed: boolean; stdout: string; stderr: string }>(
    (done) =>
      execFile(
        join(root, "node_modules/.bin/tsx"),
        [
          "--tsconfig",
          join(root, "tsconfig.json"),
          join(root, "scripts/ingest-docs.ts"),
        ],
        { cwd: folder, env: { PATH, HOME, NODE_ENV: "test", ...env } },
        (error, stdout, stderr) =>
          done({ failed: error !== null, stdout, stderr })
      )
  )
}

describe("pnpm ingest", () => {
  it("reads .env and sends every page and operation", async () => {
    const { failed, stdout, stderr } = await ingest(
      `UPSTASH_VECTOR_REST_URL="${url()}"\nUPSTASH_VECTOR_REST_TOKEN="from-file"\n`
    )
    expect(stderr).toBe("")
    expect(failed).toBe(false)

    const namespace = /DOCS_VECTOR_NAMESPACE=(linea-docs-\d+)/.exec(stdout)?.[1]
    expect(namespace).toBeDefined()
    for (const request of requests)
      expect(request).toMatchObject({
        url: `/upsert-data/${namespace ?? ""}`,
        token: "Bearer from-file",
      })

    const chunks = requests.flatMap((request) => request.chunks)
    expect(stdout).toContain(`Indexed ${chunks.length.toString()} chunks`)
    expect(new Set(chunks.map(({ id }) => id)).size).toBe(chunks.length)
    expect(chunks.every(({ data }) => data.startsWith("# "))).toBe(true)

    const text = chunks.map(({ data }) => data).join("\n")
    expect(text).toContain(
      'import { LineaEnvironment, environmentKey } from "@linealabs/sdk/server"'
    )
    expect(text).toContain("export LINEA_ENVIRONMENT_ID=...")
    expect(text).not.toMatch(/<(Cards|Callout|Steps|HostedApiNotice)\b/)

    const pages = readdirSync(join(root, "content/docs"), { recursive: true })
      .map(String)
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => `/docs/${file}`.replace(/(\/index)?\.mdx$/, ""))
    expect(
      [...new Set(chunks.map(({ metadata }) => metadata.url))].sort()
    ).toEqual(
      [...pages, ...operations.map((operation) => operation.url)].sort()
    )
  })

  it("prefers values already in the environment", async () => {
    const { failed } = await ingest(
      "UPSTASH_VECTOR_REST_URL=http://from-file.invalid\nUPSTASH_VECTOR_REST_TOKEN=from-file\n",
      { UPSTASH_VECTOR_REST_URL: url(), UPSTASH_VECTOR_REST_TOKEN: "from-env" }
    )
    expect(failed).toBe(false)
    expect(requests[0]?.token).toBe("Bearer from-env")
  })

  it("names a missing setting in one line", async () => {
    const { failed, stderr } = await ingest(
      `UPSTASH_VECTOR_REST_URL="${url()}"\nUPSTASH_VECTOR_REST_TOKEN=""\n`
    )
    expect(failed).toBe(true)
    expect(stderr).toBe(
      "Could not index the docs. Set UPSTASH_VECTOR_REST_TOKEN in .env, then run it again.\n"
    )
    expect(requests).toEqual([])
  })

  it("shows what Upstash refused in one line", async () => {
    reply = { status: 422, body: { error: "No embedding model.", status: 422 } }
    const { failed, stdout, stderr } = await ingest(
      `UPSTASH_VECTOR_REST_URL="${url()}"\nUPSTASH_VECTOR_REST_TOKEN=from-file\n`
    )
    expect(failed).toBe(true)
    expect(stdout).toBe("")
    expect(stderr).toBe("Could not index the docs. No embedding model.\n")
  })
})
