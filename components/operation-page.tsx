import { Code, highlightCode } from "@/components/code"
import { CodeTabs } from "@/components/code-frame"
import { HostedApiNotice } from "@/components/hosted-api-notice"
import { Method, Path } from "@/components/operation-rows"
import type { Example, Field, Operation, Shape } from "@/lib/openapi"
import defaultMdxComponents from "fumadocs-ui/mdx"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { Fragment, type ReactNode } from "react"

const { h2: H2 } = defaultMdxComponents

const places = {
  path: "Path parameters",
  query: "Query parameters",
  header: "Headers",
}

/** Text with `code` in it. */
function Inline({ text }: { text: string }) {
  return text
    .split("`")
    .map((part, index) =>
      index % 2 === 1 ? (
        <code key={index}>{part}</code>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      )
    )
}

/** One value to a row: its name, its type, whether it is needed, and its rules. */
export function Params({
  fields,
  isAnswer = false,
}: {
  fields: Field[]
  /** In an answer, the values that may be missing are the ones to mark. */
  isAnswer?: boolean
}) {
  return (
    <ul className="params">
      {fields.map((field) => (
        <li key={field.name}>
          <p className="param-head">
            <span className="param-name">{field.name}</span>
            <span className="param-type">
              <Inline text={field.type} />
            </span>
            {isAnswer
              ? !field.required && (
                  <span className="param-need">May be missing</span>
                )
              : field.required && (
                  <span className="param-need" data-required>
                    Required
                  </span>
                )}
          </p>
          {field.rules.length > 0 && (
            <p className="param-about">
              <Inline text={field.rules.join("; ")} />
            </p>
          )}
          {(field.fields.length > 0 || field.variants.length > 0) && (
            <details className="param-more">
              <summary>
                <ChevronRight aria-hidden="true" />
                Fields of {field.name}
              </summary>
              <ShapeParams shape={field} isAnswer={isAnswer} />
            </details>
          )}
        </li>
      ))}
    </ul>
  )
}

function ShapeParams({
  shape,
  isAnswer,
}: {
  shape: Shape
  isAnswer?: boolean
}) {
  return (
    <div>
      {shape.fields.length > 0 && (
        <Params fields={shape.fields} isAnswer={isAnswer} />
      )}
      {shape.variants.map(({ title, fields }) => (
        <div key={title} className="mt-5 first:mt-0">
          <h3 className="mb-2 text-[0.9375rem] font-semibold">{title}</h3>
          <Params fields={fields} isAnswer={isAnswer} />
        </div>
      ))}
    </div>
  )
}

async function Examples({
  title,
  language,
  examples,
}: {
  title: string
  language: string
  examples: Example[]
}) {
  if (examples.length === 1)
    return <Code title={title} language={language} code={examples[0].code} />
  return (
    <CodeTabs
      title={title}
      remember={title}
      tabs={await Promise.all(
        examples.map(async ({ title: label = "", code }) => ({
          label,
          language,
          code: await highlightCode(code, language),
        }))
      )}
    />
  )
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 border-b border-fd-border py-2 sm:grid-cols-[7.5rem_1fr]">
      <dt className="text-fd-muted-foreground">{name}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  )
}

export function OperationExamples({
  operation: { requests, success },
}: {
  operation: Operation
}) {
  return (
    <div className="examples not-prose">
      <Examples title="Request" language="sh" examples={requests} />
      {success.examples.length > 0 && (
        <Examples
          title={success.status}
          language="json"
          examples={success.examples}
        />
      )}
      <p className="text-[0.8125rem] text-fd-muted-foreground">
        Replace each value in angle brackets with your own.
      </p>
    </div>
  )
}

const factsClass =
  "not-prose border-t border-fd-border text-sm leading-6 [&_code]:text-[0.8125rem]"

export function OperationPage({ operation }: { operation: Operation }) {
  const { sdk, success, scopes, errors, body, parameters } = operation
  return (
    <div className="operation">
      <div>
        <p className="endpoint not-prose">
          <Method name={operation.method} />
          <span className="min-w-0 wrap-anywhere">
            <Path path={operation.path} />
          </span>
        </p>
        <HostedApiNotice />
      </div>

      <OperationExamples operation={operation} />

      <div className="min-w-0">
        <dl className={factsClass}>
          <Fact name="Caller">{operation.caller}</Fact>
          <Fact name="Credential">{operation.credential}</Fact>
          {scopes.length > 0 && (
            <Fact name="Scope">
              <code>{scopes.join(", ")}</code>
            </Fact>
          )}
          <Fact name="SDK">
            {"client" in sdk ? (
              <>
                <code>{sdk.method}</code> on <code>{sdk.client}</code>, from{" "}
                <code>{sdk.importPath}</code>
              </>
            ) : (
              sdk.reason
            )}
          </Fact>
          <Fact name="Idempotency">{operation.idempotency}</Fact>
          <Fact name="Rate limit">{operation.rateLimit}</Fact>
        </dl>

        {Object.entries(places).map(([place, title]) => {
          const fields = parameters.filter((field) => field.in === place)
          return (
            fields.length > 0 && (
              <section key={place}>
                <H2 id={place}>{title}</H2>
                <div className="not-prose">
                  <Params fields={fields} />
                </div>
              </section>
            )
          )
        })}
        {body && (
          <>
            <H2 id="body">Body</H2>
            <div className="not-prose">
              <ShapeParams shape={body} />
            </div>
          </>
        )}

        <H2 id="response">Response</H2>
        <p>
          <code>{success.status}</code>
          {success.contentType ? (
            <>
              {" "}
              with <code>{success.contentType}</code>
              {success.shape?.type.startsWith("array") &&
                `, ${success.shape.type}`}
              .
            </>
          ) : (
            " with no body."
          )}
        </p>
        {success.shape && (
          <div className="not-prose">
            <ShapeParams shape={success.shape} isAnswer />
          </div>
        )}

        <H2 id="errors">Errors</H2>
        <p>
          What each code means is on the{" "}
          <Link href="/docs/reference/errors">error codes</Link> page.
        </p>
        <dl className={factsClass}>
          {errors.map(({ status, codes }) => (
            <Fact key={status} name={status}>
              {codes.map((code) => (
                <code key={code} className="block">
                  {code}
                </code>
              ))}
            </Fact>
          ))}
        </dl>
      </div>
    </div>
  )
}
