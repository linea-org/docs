const maxChunkLength = 1_400
const chunkOverlap = 180

function splitLongText(text: string) {
  const chunks: string[] = []
  let start = 0
  while (start < text.length) {
    chunks.push(text.slice(start, start + maxChunkLength))
    start += maxChunkLength - chunkOverlap
  }
  return chunks
}

/** Splits a page into pieces small enough to search and to send to a model. */
export function chunkDocument(text: string) {
  const chunks: string[] = []
  let current = ""
  for (const paragraph of text.split(/\n{2,}/).filter(Boolean)) {
    if (paragraph.length > maxChunkLength) {
      if (current) chunks.push(current)
      chunks.push(...splitLongText(paragraph))
      current = ""
      continue
    }
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph
    if (candidate.length <= maxChunkLength) {
      current = candidate
      continue
    }
    chunks.push(current)
    current = `${current.slice(-chunkOverlap)}\n\n${paragraph}`
  }
  if (current) chunks.push(current)
  return chunks
}
