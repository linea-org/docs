import { resolveKeyName, resolveProviderId } from "@/lib/ai-registry"
import { createAnthropic } from "@ai-sdk/anthropic"
import { createGroq } from "@ai-sdk/groq"
import { createOpenAI } from "@ai-sdk/openai"
import { createXai } from "@ai-sdk/xai"
import type { APICallError, LanguageModel } from "ai"

const CONFIGURATION_ERROR =
  "Set a supported provider API key to enable docs chat. DOCS_AI_MODEL is optional."
const modelCandidates = [
  "gpt-5-mini",
  "claude-haiku-4-5-20251001",
  "openai/gpt-oss-20b",
  "grok-4.5",
]

function isConfiguredKey(value: string | undefined): value is string {
  return Boolean(
    value && !value.includes("xxxxx") && !value.startsWith("replace-")
  )
}

function createModel(model: string, apiKey: string): LanguageModel {
  const providerId = resolveProviderId(model)
  if (providerId === "openai") return createOpenAI({ apiKey })(model)
  if (providerId === "anthropic") return createAnthropic({ apiKey })(model)
  if (providerId === "groq") return createGroq({ apiKey })(model)
  if (providerId === "xai") return createXai({ apiKey })(model)
  throw new Error(`Unsupported docs AI provider for model: "${model}"`)
}

export function resolveDocsModel() {
  const configuredModel = process.env.DOCS_AI_MODEL?.trim()
  const candidates = configuredModel ? [configuredModel] : modelCandidates
  for (const model of candidates) {
    const keyName = resolveKeyName(model)
    const apiKey = process.env[keyName]
    if (isConfiguredKey(apiKey)) return createModel(model, apiKey)
  }
  throw new Error(CONFIGURATION_ERROR)
}

/** The provider can refuse a call, or send an error within an answer it has started. */
type ProviderError = Partial<
  Pick<APICallError, "statusCode" | "responseHeaders" | "responseBody">
> & { type?: string }

/** What a reader sees. The reason goes to the log. */
export function getDocsModelError(error: unknown) {
  if (error instanceof Error && error.message === CONFIGURATION_ERROR)
    return CONFIGURATION_ERROR
  return (error as ProviderError | undefined)?.statusCode === 429
    ? "Ask Linea is busy right now. Try again in a minute."
    : "The docs assistant is temporarily unavailable."
}

/** The error itself holds the question, and so can the provider's message, so only its codes are logged. */
export function logDocsModelError(error: unknown) {
  const { statusCode, responseHeaders, responseBody, type } = (error ??
    {}) as ProviderError
  const find = (name: string) =>
    new RegExp(`"${name}"\\s*:\\s*"(\\w+)"`).exec(responseBody ?? "")?.[1]
  const details = {
    name: error instanceof Error ? error.name : typeof error,
    status: statusCode,
    code: find("code"),
    type: type ?? find("type"),
    retryAfter: responseHeaders?.["retry-after"],
    tokensLeft: responseHeaders?.["x-ratelimit-remaining-tokens"],
  }
  console.error("Ask Linea: the model failed.", JSON.stringify(details))
}
