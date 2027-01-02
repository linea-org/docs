import {
  type Example,
  type Field,
  type Operation,
  type Shape,
  type CredentialGroup,
  credentialNames,
  operations,
} from "@/lib/openapi"

export const hostedApiNotice = {
  text: "The hosted API isn't open yet.",
  link: "Join the waitlist",
  href: "https://platform.getlinea.app",
  rest: "for access.",
}

/** For pages that need the dashboard as well as the API. */
export const dashboardNotice = {
  text: "Access is by waitlist.",
  detail:
    "Only people from the waitlist can sign in to the Linea dashboard today.",
  link: hostedApiNotice.link,
  href: hostedApiNotice.href,
  rest: "if you don't have access.",
}

const noticeMarkdown = `> ${hostedApiNotice.text} [${hostedApiNotice.link}](${hostedApiNotice.href}) ${hostedApiNotice.rest}`
const dashboardMarkdown = `> **${dashboardNotice.text}** ${dashboardNotice.detail} ${hostedApiNotice.text} [${dashboardNotice.link}](${dashboardNotice.href}) ${dashboardNotice.rest}`

function fieldLines(fields: Field[], indent = ""): string[] {
  return fields.flatMap((field) => [
    `${indent}- \`${field.name}\` (${[field.type, field.required ? "required" : "optional", ...field.rules].join("; ")})`,
    ...shapeLines(field, `${indent}  `),
  ])
}

function shapeLines(shape: Shape, indent = ""): string[] {
  return [
    ...fieldLines(shape.fields, indent),
    ...shape.variants.flatMap((variant) => [
      `${indent}- ${variant.title}:`,
      ...fieldLines(variant.fields, `${indent}  `),
    ]),
  ]
}

function section(title: string, lines: string[]) {
  return lines.length > 0 ? [`## ${title}`, lines.join("\n")] : []
}

const fence = (language: string, code: string) =>
  `\`\`\`${language}\n${code}\n\`\`\``

const examples = (language: string, list: Example[]) =>
  list.flatMap(({ title, code }) => [
    ...(title ? [`${title}:`] : []),
    fence(language, code),
  ])

/** The same facts as the operation's page, as Markdown. */
export function operationMarkdown(operation: Operation) {
  const { sdk, success } = operation
  return [
    operation.summary,
    `\`${operation.method} ${operation.path}\``,
    noticeMarkdown,
    [
      `- Caller: ${operation.caller}`,
      `- Credential: ${operation.credential}`,
      ...operation.scopes.map((scope) => `- Scope: \`${scope}\``),
      "client" in sdk
        ? `- SDK: \`${sdk.method}\` on \`${sdk.client}\` from \`${sdk.importPath}\``
        : `- SDK: ${sdk.reason}`,
      `- Idempotency: ${operation.idempotency}`,
      `- Rate limit: ${operation.rateLimit}`,
    ].join("\n"),
    "## Example",
    ...examples("sh", operation.requests),
    ...section(
      "Parameters",
      operation.parameters.map(
        (parameter) =>
          `- \`${parameter.name}\` (${[parameter.in, parameter.type, parameter.required ? "required" : "optional", ...parameter.rules].join("; ")})`
      )
    ),
    ...section("Body", operation.body ? shapeLines(operation.body) : []),
    "## Response",
    `\`${success.status}\`${success.contentType ? ` \`${success.contentType}\`` : ", no body"}`,
    ...(success.shape ? [shapeLines(success.shape).join("\n")] : []),
    ...examples("json", success.examples),
    ...section(
      "Errors",
      operation.errors.map(
        ({ status, codes }) =>
          `- \`${status}\`: ${codes.map((code) => `\`${code}\``).join(", ")}`
      )
    ),
  ].join("\n\n")
}

function operationTable(group: CredentialGroup) {
  return [
    "| Operation | Method and path | Credential | Scope |",
    "| --- | --- | --- | --- |",
    ...operations
      .filter((operation) => operation.group === group)
      .map(
        ({ id, url, method, path, credential, scopes }) =>
          `| [\`${id}\`](${url}) | \`${method} ${path}\` | ${credential} | ${scopes.map((scope) => `\`${scope}\``).join(", ")} |`
      ),
  ].join("\n")
}

/** Writes out the components that hold content, so a page reads the same as Markdown. */
export function expandComponents(markdown: string) {
  return markdown
    .replace(/<HostedApiNotice covers="dashboard"\s*\/>/g, dashboardMarkdown)
    .replace(/<HostedApiNotice\s*\/>/g, noticeMarkdown)
    .replace(/<OperationCount\s*\/>/g, String(operations.length))
    .replace(
      /<Operations group="(\w+)">([\s\S]*?)<\/Operations>/g,
      (_match, group: string, text: string) =>
        `## ${credentialNames[group]}\n\n${text.trim()}\n\n${operationTable(group as CredentialGroup)}`
    )
    .replace(/<\/?OperationFilter>\n*/g, "")
}
