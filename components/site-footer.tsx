import { LineaMark } from "@/components/linea-mark"
import { gitConfig, websiteUrl } from "@/lib/shared"
import { source } from "@/lib/source"
import Link from "next/link"

const linkGroups = [
  {
    title: "Documentation",
    links: [
      { title: "Getting started", href: "/docs/getting-started" },
      { title: "How-to guides", href: "/docs/guides" },
      ...(source.getPage(["examples"])
        ? [{ title: "Examples", href: "/docs/examples" }]
        : []),
      { title: "Reference", href: "/docs/reference" },
      { title: "Explanation", href: "/docs/explanation" },
    ],
  },
  {
    title: "Build with us",
    links: [
      { title: "Linea API", href: "/docs/reference/api" },
      { title: "Glossary", href: "/docs/reference/glossary" },
      { title: "Contributing", href: "/docs/guides/contributing" },
      {
        title: "GitHub",
        href: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
      },
    ],
  },
  {
    title: "Linea",
    links: [
      { title: "getlinea.app", href: websiteUrl },
      { title: "Contact", href: `${websiteUrl}/contact` },
      { title: "Privacy", href: `${websiteUrl}/privacy` },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-fd-border">
      <div className="wrap grid grid-cols-2 gap-x-5 gap-y-5 py-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-md:order-last max-md:col-span-2">
          <LineaMark />
          <p className="mt-2 text-sm text-fd-muted-foreground">
            © {new Date().getFullYear()} Linea
          </p>
        </div>
        {linkGroups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-sm font-medium">{group.title}</h2>
            <ul className="mt-1">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-9 items-center rounded-sm text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground max-md:min-h-11"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  )
}
