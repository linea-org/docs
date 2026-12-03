import { docsContentRoute, docsImageRoute, docsRoute } from "@/lib/shared"
import { llms, loader } from "fumadocs-core/source"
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

export const source = loader({
  baseUrl: docsRoute,
  source: docs.toFumadocsSource(),
  plugins: [lucideIconsPlugin()],
})

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText("processed")}`,
})

export { docsContentRoute, docsImageRoute }
