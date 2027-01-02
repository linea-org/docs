import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { readdir, readFile } from "node:fs/promises"
import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { Index } from "@upstash/vector"
import { expandComponents, operationMarkdown } from "../lib/api-markdown"
import { operations } from "../lib/openapi"

type DocsVectorMetadata = {
  title: string
  url: string
}

const docsDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../content/docs"
)
const namespace = `linea-docs-${Date.now()}`
const maxChunkLength = 1_400
const chunkOverlap = 180

async function findMdxFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const nestedFiles = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name)
      return entry.isDirectory()
        ? findMdxFiles(path)
        : Promise.resolve(entry.name.endsWith(".mdx") ? [path] : [])
    })
  )
  return nestedFiles.flat()
}

function getTitle(content: string, path: string) {
  const frontmatter = content.match(/^---\s*\n([\s\S]*?)\n---/)
  const title = frontmatter?.[1]?.match(/^title:\s*(.+)$/m)?.[1]
  if (title) return title.replace(/^['"]|['"]$/g, "")
  return (
    path
      .split(sep)
      .at(-1)
      ?.replace(/\.mdx$/, "") ?? "Linea documentation"
  )
}

function getUrl(path: string) {
  const slug = relative(docsDirectory, path)
    .split(sep)
    .join("/")
    .replace(/\.mdx$/, "")
    .replace(/(^|\/)index$/, "")
  return `/docs${slug ? `/${slug}` : ""}`
}

const codeBlock = /(^[ \t]*```[\s\S]*?^[ \t]*```[ \t]*$)/m

/** Removes the MDX around the text. Code blocks stay as they are, with their own imports and tags. */
function cleanMdx(content: string) {
  return content
    .replace(/^---\s*\n[\s\S]*?\n---\s*/, "")
    .split(codeBlock)
    .map((part) =>
      codeBlock.test(part)
        ? part
        : part
            .replace(/^(import|export)\s.+$/gm, "")
            .replace(/<\/?[A-Z][^>]*>/g, "")
    )
    .join("")
    .trim()
}

function splitLongText(text: string) {
  const chunks: string[] = []
  let start = 0
  while (start < text.length) {
    chunks.push(text.slice(start, start + maxChunkLength))
    start += maxChunkLength - chunkOverlap
  }
  return chunks
}

function chunkDocument(text: string) {
  const chunks: string[] = []
  let current = ""
  for (const paragraph of text.split(/\n{2,}/).filter(Boolean)) {
    if (paragraph.length > maxChunkLength) {
      if (current) chunks.push(current)
      chunks.push(...splitLongText(paragraph))
      current = ""
      continue
    }
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph
    if (candidate.length <= maxChunkLength) {
      current = candidate
      continue
    }
    chunks.push(current)
    current = `${current.slice(-chunkOverlap)}\n\n${paragraph}`
  }
  if (current) chunks.push(current)
  return chunks
}

function getChunkId(url: string, index: number) {
  return createHash("sha256")
    .update(`${url}:${index}`)
    .digest("hex")
    .slice(0, 32)
}

/** Reads `.env` in the folder the command runs in. Values already in the environment win. */
function loadEnvFile() {
  if (existsSync(".env")) process.loadEnvFile(".env")
}

function requireSettings(names: string[]) {
  const missing = names.filter((name) => !process.env[name]?.trim())
  if (missing.length > 0)
    throw new Error(`Set ${missing.join(" and ")} in .env, then run it again.`)
}

async function main() {
  loadEnvFile()
  requireSettings(["UPSTASH_VECTOR_REST_URL", "UPSTASH_VECTOR_REST_TOKEN"])
  const files = await findMdxFiles(docsDirectory)
  const pages = [
    ...(await Promise.all(
      files.map(async (path) => {
        const source = await readFile(path, "utf8")
        return {
          title: getTitle(source, path),
          url: getUrl(path),
          text: cleanMdx(expandComponents(source)),
        }
      })
    )),
    ...operations.map((operation) => ({
      title: operation.id,
      url: operation.url,
      text: operationMarkdown(operation),
    })),
  ]
  const vectors = pages.flatMap(({ title, url, text }) =>
    chunkDocument(text).map((content, index) => ({
      id: getChunkId(url, index),
      data: `# ${title}\n\n${content}`,
      metadata: { title, url },
    }))
  )
  if (vectors.length === 0)
    throw new Error("No documentation chunks were generated.")
  const docsIndex = new Index<DocsVectorMetadata>().namespace(namespace)
  for (let start = 0; start < vectors.length; start += 100) {
    await docsIndex.upsert(vectors.slice(start, start + 100))
  }
  process.stdout.write(
    `Indexed ${vectors.length} chunks from ${pages.length} docs pages.\nSet DOCS_VECTOR_NAMESPACE=${namespace} and deploy to activate this index.\n`
  )
}

main().catch((error: unknown) => {
  const { message, cause } = error as Error
  const reason = cause instanceof Error ? ` (${cause.message})` : ""
  console.error(`Could not index the docs. ${message}${reason}`)
  process.exitCode = 1
})
