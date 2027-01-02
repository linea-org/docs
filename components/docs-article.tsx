import { PageFoot, type PageFootProps } from "@/components/page-foot"
import { TocPlate } from "@/components/toc-plate"
import type { TOCItemType } from "fumadocs-core/toc"
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "fumadocs-ui/layouts/notebook/page"
import type { ReactNode } from "react"

type DocsArticleProps = {
  title: string
  heading?: ReactNode
  /** Above the title: the way back to the page this one belongs to. */
  parent?: ReactNode
  description?: string
  toc: TOCItemType[]
  full?: boolean
  /** For reference pages that set two columns or long rows. */
  wide?: boolean
  markdownUrl: string
  sourceUrl: string
  foot: Omit<PageFootProps, "title">
  children: ReactNode
}

const tocPopoverContainer = {
  role: "navigation",
  "aria-label": "On this page",
  render: <nav />,
}

/** What every page inside the docs shares: its top, its contents list and its foot. */
export function DocsArticle({
  title,
  heading = title,
  parent,
  description,
  toc,
  full,
  wide = false,
  markdownUrl,
  sourceUrl,
  foot,
  children,
}: DocsArticleProps) {
  return (
    <DocsPage
      toc={toc}
      tabIndex={-1}
      full={full}
      className={`*:mx-auto *:w-full ${wide ? "*:max-w-[76rem]" : "*:max-w-[46rem]"} md:pt-8 xl:pt-10`}
      breadcrumb={{ enabled: false }}
      footer={{ enabled: false }}
      tableOfContent={{
        single: false,
        style: "normal",
        footer: <TocPlate />,
        // Without headings it keeps its place, so the sheet stays as wide as on the other pages.
        container: {
          className: toc.length > 0 ? "pt-6 ps-6" : "invisible",
          role: "navigation",
          "aria-labelledby": "toc-title",
        },
      }}
      tableOfContentPopover={{
        style: "normal",
        enabled: !full && toc.length > 0,
        container: tocPopoverContainer,
      }}
    >
      <header className="grid grid-cols-1 items-start gap-x-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        {parent && <div className="lg:col-span-2">{parent}</div>}
        <DocsTitle className="wrap-anywhere">{heading}</DocsTitle>
        <div className="joined max-lg:order-last max-lg:mt-4 max-lg:justify-self-start lg:mt-1">
          <MarkdownCopyButton
            markdownUrl={markdownUrl}
            aria-label="Copy page as Markdown"
            data-tip="Copy as Markdown"
          >
            {false}
          </MarkdownCopyButton>
          <ViewOptionsPopover
            markdownUrl={markdownUrl}
            githubUrl={sourceUrl}
            aria-label="Open this page in"
            data-tip="Open in"
          >
            {false}
          </ViewOptionsPopover>
        </div>
        <DocsDescription className="mt-3 mb-0 text-pretty lg:col-span-2">
          {description}
        </DocsDescription>
      </header>
      <DocsBody className="mt-4">{children}</DocsBody>
      <PageFoot title={title} {...foot} />
    </DocsPage>
  )
}
