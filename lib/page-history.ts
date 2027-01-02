import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"

const git = (...args: string[]) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim()

/** In a shallow clone, Git reports the oldest commit it has as the last change to every older file. */
function oldestKnownCommits() {
  const file = git("rev-parse", "--git-path", "shallow")
  return existsSync(file) ? readFileSync(file, "utf8").split("\n") : []
}

/** When a file in this repository last changed, or nothing if Git cannot say for sure. */
export function lastUpdated(path: string) {
  try {
    const [commit, date] = git(
      "log",
      "-1",
      "--format=%H %cI",
      "--",
      path
    ).split(" ")
    if (!date || oldestKnownCommits().includes(commit)) return
    return new Date(date)
  } catch {
    return
  }
}
