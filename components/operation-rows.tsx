import Link from "next/link"
import { Fragment } from "react"

export function Method({ name }: { name: string }) {
  return (
    <span data-method={name} className="method">
      {name}
    </span>
  )
}

/** A path that may break after a slash, so it is never cut off. */
export function Path({ path }: { path: string }) {
  return path
    .split("/")
    .filter(Boolean)
    .map((segment, index) => (
      <Fragment key={index}>
        /<wbr />
        {segment}
      </Fragment>
    ))
}

/** An operation in a list: its method, name and path, and a note at the end. */
export function OperationRow({
  operation: { id, url, method, path },
  note,
}: {
  operation: { id: string; url: string; method: string; path: string }
  note?: string
}) {
  return (
    <Link href={url} className="op">
      <Method name={method} />
      <span className="op-name">{id}</span>
      <span className="op-path">
        <Path path={path} />
      </span>
      <span className="op-scope">{note}</span>
    </Link>
  )
}
