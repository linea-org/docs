import { docsRepoUrl, gitConfig, siteUrl } from "@/lib/shared"
import { FileJson, Flag, Pencil } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

type Neighbour = { name: ReactNode; url: string }

export type PageFootProps = {
  title: string
  url: string
  /** A page written by hand can be edited. A generated one links to what it is made from. */
  edit?: string
  generatedFrom?: string
  updated?: Date
  previous?: Neighbour
  next?: Neighbour
}

function issueUrl(title: string, url: string) {
  const query = new URLSearchParams({
    title: `Docs: ${title}`,
    body: `Page: ${siteUrl}${url}\n\nWhat is wrong or missing?\n`,
  })
  return `${docsRepoUrl}/issues/new?${query}`
}

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "long",
  timeZone: "UTC",
})

const editPath = (path: string) =>
  path.split("/").map(encodeURIComponent).join("/")

export function PageFoot({
  title,
  url,
  edit,
  generatedFrom,
  updated,
  previous,
  next,
}: PageFootProps) {
  return (
    <footer className="mt-12">
      {(previous || next) && (
        <nav aria-label="Previous and next page" className="pager">
          {previous && (
            <Link href={previous.url} rel="prev">
              <small>Previous</small>
              <span>{previous.name}</span>
            </Link>
          )}
          {next && (
            <Link href={next.url} rel="next">
              <small>Next</small>
              <span>{next.name}</span>
            </Link>
          )}
        </nav>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-x-2 border-t border-fd-border pt-3">
        {edit && (
          <a
            href={`${docsRepoUrl}/edit/${gitConfig.branch}/${editPath(edit)}`}
            className="btn btn-quiet -ms-3"
          >
            <Pencil aria-hidden="true" />
            Edit this page
          </a>
        )}
        {generatedFrom && (
          <a href={generatedFrom} className="btn btn-quiet -ms-3">
            <FileJson aria-hidden="true" />
            View the source
          </a>
        )}
        <a href={issueUrl(title, url)} className="btn btn-quiet">
          <Flag aria-hidden="true" />
          Report a problem
        </a>
        {updated && (
          <p className="text-[0.8125rem] text-fd-muted-foreground max-lg:w-full max-lg:py-2 lg:ms-auto">
            Last updated{" "}
            <time dateTime={updated.toISOString()}>
              {dateFormat.format(updated)}
            </time>
          </p>
        )}
      </div>
    </footer>
  )
}
