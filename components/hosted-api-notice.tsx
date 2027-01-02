import { Callout } from "@/components/callout"
import { dashboardNotice, hostedApiNotice } from "@/lib/api-markdown"

/** The one way these docs say what isn't open yet. `covers` adds that sign-in is by waitlist. */
export function HostedApiNotice({ covers }: { covers?: "dashboard" }) {
  const dashboard = covers === "dashboard"
  const { text, link, href, rest } = dashboard
    ? dashboardNotice
    : hostedApiNotice
  return (
    <Callout type="warning">
      <p>
        <strong className="font-semibold">{text}</strong>{" "}
        {dashboard && (
          <>
            {dashboardNotice.detail} {hostedApiNotice.text}{" "}
          </>
        )}
        <a href={href} className="text-link">
          {link}
        </a>{" "}
        {rest}
      </p>
    </Callout>
  )
}
