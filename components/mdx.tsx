import { Callout } from "@/components/callout"
import { CodeFrame } from "@/components/code-frame"
import { DocsLinks } from "@/components/docs-links"
import { HostedApiNotice } from "@/components/hosted-api-notice"
import { Mermaid } from "@/components/mdx/mermaid"
import {
  type OperationEntry,
  OperationFilter,
  OperationGroup,
} from "@/components/operation-filter"
import {
  type CredentialGroup,
  credentialNames,
  operations,
} from "@/lib/openapi"
import { Step, Steps } from "fumadocs-ui/components/steps"
import { Tab, Tabs } from "fumadocs-ui/components/tabs"
import defaultMdxComponents from "fumadocs-ui/mdx"
import type { MDXComponents } from "mdx/types"
import type { ComponentProps, ReactNode } from "react"

const entries: OperationEntry[] = operations.map(
  ({ id, url, method, path, credential, scopes, group }) => ({
    id,
    url,
    method,
    path,
    credential,
    scopes,
    group,
  })
)

// When one of these holds content, `expandComponents` in lib/api-markdown.ts writes it out as Markdown.
const apiComponents = {
  HostedApiNotice,
  OperationCount: () => operations.length,
  Operations: ({
    group,
    children,
  }: {
    group: CredentialGroup
    children?: ReactNode
  }) => (
    <OperationGroup
      name={credentialNames[group]}
      operations={entries.filter((entry) => entry.group === group)}
    >
      {children}
    </OperationGroup>
  ),
  OperationFilter: ({ children }: { children: ReactNode }) => (
    <OperationFilter operations={entries}>{children}</OperationFilter>
  ),
}

/** A table wider than the page scrolls inside its own frame, with the keyboard too. */
function Table(props: ComponentProps<"table">) {
  return (
    <div
      role="group"
      aria-label="Table"
      tabIndex={0}
      className="my-6 prose-no-margin overflow-auto"
    >
      <table {...props} />
    </div>
  )
}

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    ...apiComponents,
    pre: CodeFrame,
    table: Table,
    Callout,
    DocsLinks,
    Mermaid,
    Step,
    Steps,
    Tab,
    Tabs,
    ...components,
  } satisfies MDXComponents
}

export const useMDXComponents = getMDXComponents

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>
}
