import { DocsShell } from "@/components/docs-shell"
import { SiteFooter } from "@/components/site-footer"

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <DocsShell home>
      <div className="flex flex-1 flex-col">
        {children}
        <SiteFooter />
      </div>
    </DocsShell>
  )
}
