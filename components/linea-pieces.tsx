import { GitHubMark } from "@/components/github-mark"

/*
 * Small, still pieces of Linea for the pictures, after the components in @linealabs/sdk-react/ui.
 * They hold no real buttons: a picture hides them from the keyboard and from screen readers.
 */

/** A question and its answer, from the travel chat example. */
export function ChatPiece() {
  return (
    <span className="piece">
      <span className="piece-row">
        <b>You</b>
        <span>Is breakfast included?</span>
      </span>
      <span className="piece-row">
        <b>Assistant</b>
        <span>Yes, from 07:30.</span>
      </span>
    </span>
  )
}

/** A run that stopped at its last step until someone answers. */
export function RunPiece() {
  return (
    <span className="piece">
      <span className="piece-row piece-step" data-status="succeeded">
        Find the order
      </span>
      <span className="piece-row piece-step" data-status="paused">
        <b>Refund £186</b>
        <span className="piece-quiet">Waiting for approval</span>
      </span>
    </span>
  )
}

/** A request with its two answers, from the store approvals example. */
export function ApprovalPiece() {
  return (
    <span className="piece">
      <span className="piece-row">
        <b>Refund £186</b>
        <span className="piece-quiet">Order HG-20418</span>
      </span>
      <span className="piece-answers">
        <span>Reject</span>
        <span>Approve</span>
      </span>
    </span>
  )
}

export function ConnectionPiece() {
  return (
    <span className="piece">
      <span className="piece-row piece-pair">
        <b>
          <GitHubMark />
          GitHub
        </b>
        <span className="piece-good">Connected</span>
      </span>
    </span>
  )
}

/** Two Environments, each on the version it was given. */
export function EnvironmentsPiece() {
  return (
    <span className="piece">
      <span className="piece-row piece-pair">
        <b>Development</b>
        <span className="piece-quiet">Version 5</span>
      </span>
      <span className="piece-row piece-pair">
        <b>Production</b>
        <span className="piece-quiet">Version 4</span>
      </span>
    </span>
  )
}
