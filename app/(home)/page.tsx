import { type CardItem, Cards } from "@/components/cards"
import { SearchField } from "@/components/home-search"
import {
  ApprovalPiece,
  ChatPiece,
  ConnectionPiece,
  EnvironmentsPiece,
  RunPiece,
} from "@/components/linea-pieces"
import { Picture, type Scene } from "@/components/picture"
import { dashboardNotice, hostedApiNotice } from "@/lib/api-markdown"
import { source } from "@/lib/source"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"

const description =
  "Linea is a runtime and control plane for production agents. Its SDKs and protocol are open source under Apache 2.0."

export const metadata: Metadata = {
  title: { absolute: "Linea Docs" },
  description,
  alternates: { canonical: "/" },
}

const cards: CardItem[] = [
  {
    title: "Run one agent",
    about: "Start an Agent from your server and print its answer.",
    href: "/docs/getting-started",
  },
  {
    title: "Call the API",
    about: "Pick a credential, send a request and read the errors.",
    href: "/docs/guides/call-the-api",
  },
  {
    title: "Use the SDK",
    about: "TypeScript clients for your backend, the browser and React.",
    href: "/docs/reference/sdk",
  },
]

const features: {
  title: string
  about: string
  action: string
  href: string
  scene: Scene
  piece: ReactNode
}[] = [
  {
    title: "Examples",
    about:
      "Run a demo app on your own computer. Four of them need no account and no key.",
    action: "See the examples",
    href: "/docs/examples",
    scene: "river",
    piece: <ChatPiece />,
  },
  {
    title: "Concepts",
    about:
      "How a run starts, pauses for an approval and finishes, and who may do what.",
    action: "Read the concepts",
    href: "/docs/explanation",
    scene: "dusk",
    piece: <RunPiece />,
  },
]

const guides: {
  title: string
  about: string
  href: string
  scene: Scene
  piece: ReactNode
}[] = [
  {
    title: "Set up approvals",
    about: "Choose who reviews, and let them approve or reject in your app.",
    href: "/docs/guides/set-up-approvals",
    scene: "morning",
    piece: <ApprovalPiece />,
  },
  {
    title: "Add a connector",
    about: "Connect GitHub for your whole app, or let each user connect.",
    href: "/docs/guides/add-a-connector",
    scene: "rock",
    piece: <ConnectionPiece />,
  },
  {
    title: "Use environments and versions",
    about: "Save a Workflow, create a version and start the one you chose.",
    href: "/docs/guides/environments-and-versions",
    scene: "ledge",
    piece: <EnvironmentsPiece />,
  },
]

export default function HomePage() {
  const hasExamples = Boolean(source.getPage(["examples"]))
  return (
    <main id="home-content" tabIndex={-1} className="home">
      <div className="banner">
        <div>
          <h1>Run AI agents from your own code</h1>
          <p>Guides and reference for the Linea SDK and API.</p>
        </div>
        <Link href="/docs/getting-started" className="btn btn-main btn-large">
          Get started
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>

      <SearchField large />

      <Cards label="Where to start" items={cards} />

      <div className="features">
        {features
          .filter(({ href }) => href !== "/docs/examples" || hasExamples)
          .map(({ title, about, action, href, scene, piece }) => (
            <section key={href} className="feature">
              <div>
                <h2>{title}</h2>
                <p>{about}</p>
                <Link href={href} className="btn btn-main">
                  {action}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>
              <Picture scene={scene}>{piece}</Picture>
            </section>
          ))}
      </div>

      <section aria-labelledby="featured">
        <h2 id="featured">Featured</h2>
        <a href={dashboardNotice.href} className="featured">
          <Picture scene="dusk" />
          <span>
            <span className="entry-title">
              {dashboardNotice.text.replace(/\.$/, "")}
            </span>
            <span className="entry-about">
              {dashboardNotice.detail} {hostedApiNotice.text}
            </span>
            <span className="featured-link">
              {dashboardNotice.link}
              <ArrowUpRight aria-hidden="true" />
            </span>
          </span>
        </a>
      </section>

      <section aria-labelledby="guides">
        <div className="home-heading">
          <h2 id="guides">Guides</h2>
          <Link href="/docs/guides" className="btn btn-quiet">
            View all
          </Link>
        </div>
        <ul className="entries">
          {guides.map(({ title, about, href, scene, piece }) => (
            <li key={href}>
              <Link href={href} className="entry">
                <Picture scene={scene}>{piece}</Picture>
                <span>
                  <span className="entry-title">{title}</span>
                  <span className="entry-about">{about}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
