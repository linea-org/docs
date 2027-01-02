import { expandComponents, operationMarkdown } from "@/lib/api-markdown"
import { type Operation, operations } from "@/lib/openapi"
import { docsContentRoute, docsImageRoute, docsRoute } from "@/lib/shared"
import {
  type InferPageType,
  type MetaData,
  type PageData,
  type StaticSource,
  llms,
  loader,
} from "fumadocs-core/source"
import { lucideIconsPlugin } from "fumadocs-core/source/lucide-icons"
import { metaSchema, pageSchema } from "fumadocs-core/source/schema"
import { defineDocs } from "fumadocs-mdx/macro"
import { z } from "zod"

const docs = defineDocs({
  dir: "content/docs",
  docs: {
    // metaTitle overrides the <title> and og:title only; title stays the H1.
    schema: pageSchema.extend({ metaTitle: z.string().optional() }),
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
})

/** One page for each operation in the OpenAPI document. The sidebar leaves them out. */
function operationPages(): StaticSource<{
  pageData: PageData & { title: string; operation: Operation }
  metaData: MetaData
}> {
  return {
    files: operations.map((operation) => ({
      type: "page",
      path: `reference/operations/${operation.id}.json`,
      slugs: ["reference", "api", operation.id],
      data: {
        title: operation.id,
        description: operation.summary,
        operation,
        structuredData: {
          headings: [],
          contents: [
            {
              heading: undefined,
              content: `${operation.method} ${operation.path}`,
            },
            { heading: undefined, content: operation.summary },
          ],
        },
      },
    })),
  }
}

export const source = loader(
  { docs: docs.toFumadocsSource(), operations: operationPages() },
  {
    baseUrl: docsRoute,
    plugins: [lucideIconsPlugin()],
    pageTree: { generateFallback: false },
  }
)

export type DocsPage = InferPageType<typeof source>

/** The text of a page as Markdown, without its title. */
export async function getPageText(page: DocsPage) {
  return page.type === "operations"
    ? operationMarkdown(page.data.operation)
    : expandComponents(await page.data.getText("processed"))
}

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await getPageText(page)}`,
})

export { docsContentRoute, docsImageRoute }
