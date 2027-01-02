export const docsAssistantUnavailable =
  "The docs assistant is temporarily unavailable."
const unreachable =
  "The docs assistant could not be reached. Check your connection."

/** A fetch that fails with the message in the response instead of its raw JSON. */
export const fetchDocsAssistant: typeof fetch = async (input, init) => {
  const response = await fetch(input, init)
  if (response.ok) return response
  const body = (await response.json().catch(() => null)) as {
    error?: unknown
  } | null
  throw new Error(
    typeof body?.error === "string" ? body.error : docsAssistantUnavailable
  )
}

/** Browsers report a lost connection as a TypeError, each with its own wording. */
export function getDocsAssistantErrorText(error: Error) {
  if (error instanceof TypeError) return unreachable
  return error.message || docsAssistantUnavailable
}
