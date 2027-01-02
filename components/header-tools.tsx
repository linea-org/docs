"use client"

import { GitHubMark } from "@/components/github-mark"
import { ThemeButton } from "@/components/theme-button"
import { gitConfig } from "@/lib/shared"

export function HeaderTools() {
  return (
    <div className="joined">
      <a
        href={`https://github.com/${gitConfig.user}/${gitConfig.repo}`}
        aria-label="Linea on GitHub"
        data-tip="GitHub"
      >
        <GitHubMark />
      </a>
      <ThemeButton />
    </div>
  )
}
