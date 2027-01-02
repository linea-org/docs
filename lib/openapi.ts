import document from "@/openapi/openapi.json"

/** `openapi/openapi.json` is a copy of `docs/openapi.json` in linea-org/linea at this commit. */
export const openapiCommit = "56e94d1b980199f3e27a90172fa44376dbcdb183"
export const openapiSourceUrl = `https://github.com/linea-org/linea/blob/${openapiCommit}/docs/openapi.json`
export const openapiPath = "openapi/openapi.json"
export const apiUrl = "/docs/reference/api"

type Schema = {
  $ref?: string
  type?: string | string[]
  title?: string
  format?: string
  pattern?: string
  enum?: string[]
  const?: string | number | boolean
  default?: unknown
  minimum?: number
  maximum?: number
  exclusiveMinimum?: number
  minLength?: number
  maxLength?: number
  minItems?: number
  maxItems?: number
  anyOf?: Schema[]
  oneOf?: Schema[]
  items?: Schema
  properties?: Record<string, Schema>
  required?: string[]
}

type Content = Record<string, { schema: Schema }>

type RawOperation = {
  operationId: string
  summary: string
  description: string
  tags: string[]
  security: Record<string, string[]>[]
  parameters: {
    in: "path" | "query" | "header"
    name: string
    required?: boolean
    schema: Schema
  }[]
  requestBody?: { content: Content }
  responses: Record<string, { description: string; content?: Content }>
  "x-linea-idempotency": string
  "x-linea-rate-limit": string
  "x-linea-sdk":
    { client: string; importPath: string; method: string } | { reason: string }
}

/** What a reader needs to know about one value. */
export type Shape = {
  type: string
  rules: string[]
  fields: Field[]
  variants: Variant[]
}
export type Field = Shape & { name: string; required: boolean }
export type Variant = { title: string; fields: Field[] }

const raw = document as unknown as {
  servers: { url: string }[]
  paths: Record<string, Record<string, RawOperation>>
  components: {
    securitySchemes: Record<string, { bearerFormat?: string; name?: string }>
  }
}

export const serverUrl = raw.servers[0].url

/** The sections of the API page, in its order. */
export const credentialGroups = [
  "environmentKey",
  "endUserSession",
  "workspaceSession",
  "workspaceKey",
] as const
export type CredentialGroup = (typeof credentialGroups)[number]

export const credentialNames: Record<string, string> = {
  environmentKey: "Environment key",
  endUserSession: "End-User session",
  workspaceSession: "Workspace session",
  workspaceKey: "Workspace key",
}

const jsonValue: Shape = {
  type: "any JSON value",
  rules: [],
  fields: [],
  variants: [],
}

function range(min: number | undefined, max: number | undefined, unit = "") {
  if (min === 1 && max === undefined && unit) return "not empty"
  if (min !== undefined && max !== undefined)
    return min === max ? `${min}${unit}` : `${min} to ${max}${unit}`
  if (min !== undefined) return `at least ${min}${unit}`
  if (max !== undefined) return `at most ${max}${unit}`
}

function rulesOf(schema: Schema) {
  const rules: (string | undefined)[] = [
    schema.enum && `One of ${schema.enum.map((v) => `\`${v}\``).join(", ")}`,
    range(schema.minimum, schema.maximum),
    schema.exclusiveMinimum !== undefined
      ? `more than ${schema.exclusiveMinimum}`
      : undefined,
    range(schema.minLength, schema.maxLength, " characters"),
    range(schema.minItems, schema.maxItems, " items"),
    // The pattern of a uuid or a date only repeats its format.
    schema.pattern && (!schema.format || schema.format === "starts_with")
      ? `matches \`${schema.pattern}\``
      : undefined,
    schema.default !== undefined
      ? `default \`${JSON.stringify(schema.default)}\``
      : undefined,
  ]
  return rules.filter((rule) => rule !== undefined)
}

function fieldsOf(schema: Schema): Field[] {
  return Object.entries(schema.properties ?? {}).map(([name, property]) => ({
    name,
    required: schema.required?.includes(name) ?? false,
    ...shapeOf(property),
  }))
}

/** The choices a schema gives. `type: ["string", "null"]` is a short way to write two of them. */
function optionsOf(schema: Schema): Schema[] | undefined {
  const { type } = schema
  return Array.isArray(type)
    ? type.map((each) => ({ ...schema, type: each }))
    : (schema.anyOf ?? schema.oneOf)
}

export function shapeOf(schema: Schema): Shape {
  // Every shared schema in the document is the recursive "any JSON value".
  if (schema.$ref) return jsonValue
  const options = optionsOf(schema)
  if (options) {
    const values = options.filter((option) => option.type !== "null")
    const orNull = values.length < options.length ? " or null" : ""
    if (values.length === 1) {
      const shape = shapeOf(values[0])
      return { ...shape, type: `${shape.type}${orNull}` }
    }
    if (values.every((option) => option.properties))
      return {
        type: `object${orNull}`,
        rules: [],
        fields: [],
        variants: values.map((option, index) => ({
          title: option.title ?? `Option ${index + 1}`,
          fields: fieldsOf(option),
        })),
      }
    return {
      ...jsonValue,
      type: `${values.map((option) => shapeOf(option).type).join(" or ")}${orNull}`,
    }
  }
  if (schema.const !== undefined)
    return { ...jsonValue, type: `\`${JSON.stringify(schema.const)}\`` }
  if (schema.type === "array" && schema.items) {
    const item = shapeOf(schema.items)
    return {
      ...item,
      type: `array of ${item.type}`,
      rules: [...rulesOf(schema), ...item.rules],
    }
  }
  if (typeof schema.type !== "string") return jsonValue
  const format =
    schema.format && schema.format !== "starts_with" ? schema.format : undefined
  return {
    type: format ?? schema.type,
    rules: rulesOf(schema),
    fields: fieldsOf(schema),
    variants: [],
  }
}

/** A value of the right shape. Anything the document does not fix is a `<placeholder>`. */
function exampleOf(
  schema: Schema,
  name: string,
  requiredOnly: boolean
): unknown {
  if (schema.$ref) return {}
  const options = optionsOf(schema)
  if (options)
    return exampleOf(
      options.find((option) => option.type !== "null") ?? options[0],
      name,
      requiredOnly
    )
  if (schema.const !== undefined) return schema.const
  if (schema.enum) return schema.enum[0]
  if (schema.type === "array")
    return schema.items ? [exampleOf(schema.items, name, requiredOnly)] : []
  if (schema.type === "object" || !schema.type)
    return Object.fromEntries(
      Object.entries(schema.properties ?? {})
        .filter(([key]) => !requiredOnly || schema.required?.includes(key))
        .map(([key, property]) => [key, exampleOf(property, key, requiredOnly)])
    )
  if (schema.type === "integer" || schema.type === "number")
    return schema.default ?? schema.minimum ?? 1
  if (schema.type === "boolean") return schema.default ?? true
  if (schema.type === "null") return null
  return `<${name}>`
}

export type Example = { title?: string; code: string }

/** One example, or one for each choice the document gives a name. */
function examplesOf(
  schema: Schema | undefined,
  write: (schema?: Schema) => string
): Example[] {
  const choices = (schema && optionsOf(schema))?.filter(({ title }) => title)
  return choices && choices.length > 1
    ? choices.map((choice) => ({ title: choice.title, code: write(choice) }))
    : [{ code: write(schema) }]
}

const jsonOf = (content: Content | undefined) =>
  content?.["application/json"]?.schema

function credentialOf({ security, parameters }: RawOperation) {
  const names = security.flatMap((option) => Object.keys(option))
  if (names.length > 0)
    return names
      .map((name, index) =>
        index === 0
          ? credentialNames[name]
          : credentialNames[name].toLowerCase()
      )
      .join(" or ")
  return parameters.some(({ name, required }) => name === "dpop" && required)
    ? "DPoP proof only"
    : "No credential"
}

function groupOf({ security, tags }: RawOperation): CredentialGroup {
  if (tags.includes("end_user")) return "endUserSession"
  const names = security.flatMap((option) => Object.keys(option))
  return credentialGroups.find((group) => names.includes(group))!
}

function curlOf(
  method: string,
  path: string,
  { security, parameters }: RawOperation,
  body?: Schema
) {
  const url = `${serverUrl}${path.replace(/\{(\w+)\}/g, "<$1>")}`
  const query = parameters
    .filter((parameter) => parameter.in === "query" && parameter.required)
    .map(({ name }) => `${name}=<${name}>`)
    .join("&")
  const lines = [
    `curl${method === "GET" ? "" : ` -X ${method}`} '${url}${query && `?${query}`}'`,
  ]
  const credential = Object.keys(security[0] ?? {})[0]
  const scheme = raw.components.securitySchemes[credential]
  if (credential === "endUserSession")
    lines.push(`-H 'Authorization: DPoP <accessToken>'`)
  else if (scheme?.bearerFormat)
    lines.push(`-H 'Authorization: Bearer <${scheme.bearerFormat}>'`)
  else if (scheme?.name) lines.push(`--cookie '${scheme.name}=<session>'`)
  for (const parameter of parameters)
    if (parameter.in === "header" && parameter.required)
      lines.push(`-H '${parameter.name}: <${parameter.name}>'`)
  if (body)
    lines.push(
      `-H 'content-type: application/json'`,
      `-d '${JSON.stringify(exampleOf(body, "body", true), null, 2)}'`
    )
  return lines.join(" \\\n  ")
}

function describe(path: string, verb: string, operation: RawOperation) {
  const method = verb.toUpperCase()
  const responses = Object.entries(operation.responses)
  const [status, success] = responses.find(([code]) => code < "300")!
  const schema = jsonOf(success.content)
  const body = jsonOf(operation.requestBody?.content)
  return {
    id: operation.operationId,
    url: `${apiUrl}/${operation.operationId}`,
    method,
    path,
    summary: operation.summary,
    caller: operation.description,
    group: groupOf(operation),
    credential: credentialOf(operation),
    scopes: [
      ...new Set(
        operation.security.flatMap((option) => Object.values(option).flat())
      ),
    ],
    idempotency: operation["x-linea-idempotency"],
    rateLimit: operation["x-linea-rate-limit"],
    sdk: operation["x-linea-sdk"],
    parameters: operation.parameters.map((parameter) => ({
      in: parameter.in,
      name: parameter.name,
      required: parameter.required ?? false,
      ...shapeOf(parameter.schema),
    })),
    body: body && shapeOf(body),
    success: {
      status,
      contentType: Object.keys(success.content ?? {})[0],
      shape: schema && shapeOf(schema),
      examples: schema
        ? examplesOf(schema, (choice) =>
            JSON.stringify(exampleOf(choice!, "value", false), null, 2)
          )
        : [],
    },
    errors: responses
      .filter(([code]) => code >= "400")
      .map(([code, response]) => ({
        status: code,
        codes:
          jsonOf(response.content)?.properties?.error.properties?.code.enum ??
          [],
      })),
    requests: examplesOf(body, (choice) =>
      curlOf(method, path, operation, choice)
    ),
  }
}

export type Operation = ReturnType<typeof describe>

const unordered = Object.entries(raw.paths).flatMap(([path, verbs]) =>
  Object.entries(verbs).map(([verb, operation]) =>
    describe(path, verb, operation)
  )
)

/** What people look for first. The document itself is in alphabetical order. */
const firstPaths = [
  "/user-sessions",
  "/subjects",
  "/conversations",
  "/executions",
]

function rank({ path }: { path: string }) {
  const index = firstPaths.findIndex((part) => path.includes(part))
  return index === -1 ? firstPaths.length : index
}

/** Every operation, in the order the API page lists them. */
export const operations = credentialGroups.flatMap((group) =>
  unordered
    .filter((operation) => operation.group === group)
    .sort((left, right) => rank(left) - rank(right))
)

export function getOperation(id: string) {
  return operations.find((operation) => operation.id === id)
}
