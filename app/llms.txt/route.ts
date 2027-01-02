import { operations } from "@/lib/openapi"
import { docsLlms } from "@/lib/source"

export const revalidate = false

export async function GET() {
  const index = await docsLlms.index()
  const api = operations.map(
    ({ id, url, method, path, summary }) =>
      `- [${id}](${url}): \`${method} ${path}\`. ${summary}`
  )
  return new Response(
    [index, "", "## Linea API operations", "", ...api].join("\n")
  )
}
