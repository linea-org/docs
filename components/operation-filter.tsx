"use client"

import { OperationRow } from "@/components/operation-rows"
import { ChevronRight, Search, X } from "lucide-react"
import {
  createContext,
  type ReactNode,
  useContext,
  useId,
  useRef,
  useState,
} from "react"

export type OperationEntry = {
  id: string
  url: string
  method: string
  path: string
  group: string
  credential: string
  scopes: string[]
}

type Filter = { words: string[]; method?: string }

const FilterContext = createContext<Filter>({ words: [] })

function matches(operation: OperationEntry, { words, method }: Filter) {
  if (method && operation.method !== method) return false
  const { id, path, credential, scopes } = operation
  const text = [id, operation.method, path, credential, ...scopes]
    .join(" ")
    .toLowerCase()
  return words.every((word) => text.includes(word))
}

/** Narrows the groups inside it to the operations someone is looking for. */
export function OperationFilter({
  operations,
  children,
}: {
  operations: OperationEntry[]
  children: ReactNode
}) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [method, setMethod] = useState<string>()
  const filter = {
    words: query.toLowerCase().split(/\s+/).filter(Boolean),
    method,
  }
  const found = operations.filter((operation) => matches(operation, filter))
  const isFiltering = filter.words.length > 0 || method !== undefined
  const methods = [...new Set(operations.map((operation) => operation.method))]
  return (
    <FilterContext value={filter}>
      <div className="not-prose mt-6 mb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="field h-10! flex-1 basis-72">
            <Search aria-hidden="true" />
            <label htmlFor={id} className="sr-only">
              Filter operations
            </label>
            <input
              ref={inputRef}
              id={id}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by name, path or scope"
              autoComplete="off"
              spellCheck={false}
              className="max-md:text-base"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear the filter"
                onClick={() => {
                  setQuery("")
                  inputRef.current?.focus()
                }}
                className="btn btn-quiet btn-icon -me-1.5 size-7!"
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
          <div role="group" aria-label="Method" className="joined h-10!">
            {[undefined, ...methods].map((name) => (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={method === name}
                onClick={() => setMethod(name)}
              >
                {name ?? "All"}
              </button>
            ))}
          </div>
        </div>
        <p
          role="status"
          className={
            isFiltering ? "mt-3 text-sm text-fd-muted-foreground" : "sr-only"
          }
        >
          {isFiltering &&
            (found.length === 0
              ? "No operation matches."
              : `${found.length} of ${operations.length} operations`)}
        </p>
      </div>
      {children}
    </FilterContext>
  )
}

/** The operations one credential opens. The first line of a group always shows how many it has. */
export function OperationGroup({
  name,
  operations,
  children,
}: {
  name: string
  operations: OperationEntry[]
  children?: ReactNode
}) {
  const filter = useContext(FilterContext)
  const [isOpen, setOpen] = useState(true)
  const isFiltering = filter.words.length > 0 || filter.method !== undefined
  const found = operations.filter((operation) => matches(operation, filter))
  if (found.length === 0) return null
  return (
    <details
      className="op-group not-prose"
      open={isOpen}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <ChevronRight aria-hidden="true" />
        <h2 id={name.toLowerCase().replaceAll(" ", "-")}>{name}</h2>
        <span className="op-count">
          {found.length} {found.length === 1 ? "operation" : "operations"}
        </span>
      </summary>
      {!isFiltering && <div className="op-about">{children}</div>}
      <ul className="op-list">
        {found.map((operation) => (
          <li key={operation.id} id={operation.id}>
            <OperationRow
              operation={operation}
              note={
                operation.scopes.join(", ") ||
                (operation.credential === name
                  ? undefined
                  : operation.credential)
              }
            />
          </li>
        ))}
      </ul>
    </details>
  )
}
