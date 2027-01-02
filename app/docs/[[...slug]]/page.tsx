import { DocsArticle } from "@/components/docs-article"
import { getMDXComponents } from "@/components/mdx"
import { OperationExamples, OperationPage } from "@/components/operation-page"
import {
  type Operation,
  apiUrl,
  openapiPath,
  openapiSourceUrl,
  operations,
} from "@/lib/openapi"
import { lastUpdated } from "@/lib/page-history"
import {
  docsRepoUrl,
  getPageImageUrl,
  getPageMarkdownUrl,
  gitConfig,
} from "@/lib/shared"
import { findSectionNeighbours } from "@/lib/section-tree"
import { source } from "@/lib/source"
import { createRelativeLink } from "fumadocs-ui/mdx"
import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Fragment } from "react"

type DocsPageProps = {
  params: Promise<{ slug?: string[] }>
}

function operationNeighbours(operation: Operation) {
  const index = operations.indexOf(operation)
  const link = (neighbour: Operation | undefined) =>
    neighbour && { name: neighbour.id, url: neighbour.url }
  return {
    previous: link(operations[index - 1]),
    next: link(operations[index + 1]),
  }
}

export default async function Page(props: DocsPageProps) {
  const params = await props.params
  const page = source.getPage(params.slug)
  if (!page) notFound()
  const markdownUrl = getPageMarkdownUrl(page).url

  if (page.type === "operations") {
    const { title, description, operation } = page.data
    return (
      <>
        <DocsArticle
          title={title}
          // A long name may break before a capital.
          heading={title.split(/(?=[A-Z])/).map((part) => (
            <Fragment key={part}>
              <wbr />
              {part}
            </Fragment>
          ))}
          parent={
            <Link href={apiUrl} className="btn btn-quiet -ms-3 mb-2">
              <ArrowLeft aria-hidden="true" />
              Linea API
            </Link>
          }
          description={description}
          toc={[]}
          full
          markdownUrl={markdownUrl}
          sourceUrl={openapiSourceUrl}
          foot={{
            url: page.url,
            generatedFrom: openapiSourceUrl,
            updated: lastUpdated(openapiPath),
            ...operationNeighbours(operation),
          }}
        >
          <OperationPage operation={operation} />
        </DocsArticle>
        <aside aria-label="Example" className="operation-aside">
          <OperationExamples operation={operation} />
        </aside>
      </>
    )
  }

  const MDX = page.data.body
  const file = `content/docs/${page.path}`
  return (
    <DocsArticle
      title={page.data.title}
      description={page.data.description}
      toc={page.data.toc}
      full={page.data.full}
      wide={page.data.full}
      markdownUrl={markdownUrl}
      sourceUrl={`${docsRepoUrl}/blob/${gitConfig.branch}/${file}`}
      foot={{
        url: page.url,
        edit: file,
        updated: lastUpdated(file),
        ...findSectionNeighbours(page.url),
      }}
    >
      <MDX
        components={getMDXComponents({
          a: createRelativeLink(source, page),
        })}
      />
    </DocsArticle>
  )
}

export function generateStaticParams() {
  return source.generateParams()
}

export async function generateMetadata(
  props: DocsPageProps
): Promise<Metadata> {
  const params = await props.params
  const page = source.getPage(params.slug)
  if (!page) notFound()
  return {
    title:
      (page.type === "docs" ? page.data.metaTitle : undefined) ??
      page.data.title,
    description: page.data.description,
    alternates: { canonical: page.url },
    openGraph: {
      images: getPageImageUrl(page).url,
    },
  }
}
