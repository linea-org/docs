// Vercel and CI clone only the newest commits, which is not enough to say when a page last changed.
// This fetches the rest before the build. If it cannot, pages it is not sure about show no date.
import { execFileSync } from "node:child_process"

const git = (...args: string[]) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 60_000,
  }).trim()

try {
  if (git("rev-parse", "--is-shallow-repository") === "true") {
    git(
      "fetch",
      "--unshallow",
      "--no-tags",
      "https://github.com/linea-org/docs.git",
      git("rev-parse", "HEAD")
    )
    console.log("Fetched the full Git history for page dates.")
  }
} catch (error) {
  console.warn(
    `Could not fetch the full Git history, so some pages show no date. ${String(error)}`
  )
}
