import {
  rehypeCodeDefaultOptions,
  remarkMdxMermaid,
} from "fumadocs-core/mdx-plugins"
import { defineConfig } from "fumadocs-mdx/config"
import { codeThemes } from "./lib/code-themes"

export default defineConfig({
  mdxOptions: {
    remarkPlugins: [remarkMdxMermaid],
    rehypeCodeOptions: {
      themes: codeThemes,
      transformers: [
        ...(rehypeCodeDefaultOptions.transformers ?? []),
        {
          name: "linea:language",
          pre(node) {
            node.properties["data-language"] = this.options.lang
          },
        },
      ],
    },
  },
})
