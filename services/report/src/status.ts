/** Status machine: open -> triaged -> in-progress -> resolved | closed-not-planned. Driven by the GitHub webhook. */
import type { Status } from "./types";

const ORDER: Record<Status, number> = { pending: 0, open: 1, triaged: 2, "in-progress": 3, resolved: 4, "closed-not-planned": 4 };

const TRIAGED_LABELS = new Set(["accepted", "triaged"]);
const PROGRESS_LABELS = new Set(["in-progress", "status:in-progress", "stage:diagnose", "stage:draft", "stage:fix", "stage:review", "stage:kb"]);

export type IssueEvent =
  | { type: "closed"; stateReason?: string | null }
  | { type: "reopened" }
  | { type: "labeled"; label: string }
  | { type: "commented"; byBot?: boolean };

/** Pure transition. Returns the new status (possibly unchanged). */
export function nextStatus(current: Status, ev: IssueEvent): Status {
  switch (ev.type) {
    case "closed":
      return ev.stateReason === "not_planned" ? "closed-not-planned" : "resolved";
    case "reopened":
      return "open";
    case "labeled": {
      if (current === "resolved" || current === "closed-not-planned") return current; // a closed issue is moved by reopen only
      const target: Status | null = PROGRESS_LABELS.has(ev.label) ? "in-progress" : TRIAGED_LABELS.has(ev.label) ? "triaged" : null;
      return target && ORDER[target] > ORDER[current] ? target : current;
    }
    case "commented":
      // a person answered on the issue: someone is looking at it. Never moves backwards, never from closed.
      if (ev.byBot) return current;
      return current === "open" || current === "pending" ? "triaged" : current;
  }
}
