import { readdirSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const content = new URL("../content/docs/", import.meta.url)
const month =
  "(January|February|March|April|May|June|July|August|September|October|November|December)"
const date = new RegExp(`\\b(\\d{1,2} ${month}|${month} \\d{1,2})\\b`)
const availability = /hosted|launch|early.access/i

describe("docs content", () => {
  it("names no date for the hosted API", () => {
    const dated = readdirSync(fileURLToPath(content), { recursive: true })
      .map(String)
      .filter((file) => file.endsWith(".mdx"))
      .flatMap((file) =>
        readFileSync(new URL(file, content), "utf8")
          .split("\n")
          .filter((line) => availability.test(line) && date.test(line))
          .map((line) => `${file}: ${line.trim()}`)
      )

    expect(dated).toEqual([])
  })
})
