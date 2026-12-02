"use client"

import { ReportIssue } from "@/registry/bases/base/blocks/report-issue/components/report-issue"
import type {
  MineResult,
  SubmitResult,
} from "@/registry/bases/base/blocks/report-issue/lib/report-client/schema"

// The preview never calls a service: it swaps the server actions for local ones.
// In an app, leave `onSubmit` / `loadMine` out and the block uses submitReport / myReports.
const onSubmit = async (): Promise<SubmitResult> => {
  await new Promise((r) => setTimeout(r, 600))
  return { ok: true, ref: "RPT-DEMO-0001", status: "received" }
}

const loadMine = async (): Promise<MineResult> => ({
  ok: true,
  reports: [
    {
      ref: "RPT-DEMO-0001",
      title: "[bug/visual] The save button overlaps the footer",
      status: "in-progress",
      kind: "bug",
      updatedAt: "2026-12-01T09:00:00Z",
      issueUrl: "https://github.com/databayt/codebase/issues/9",
    },
    {
      ref: "RPT-DEMO-0002",
      title: "[bug/data] Timetable shows the wrong day",
      status: "resolved",
      kind: "bug",
      updatedAt: "2026-11-28T09:00:00Z",
    },
    {
      ref: "RPT-DEMO-0003",
      title: "[feature/other] Dark mode for the print view",
      status: "closed-not-planned",
      kind: "feature",
      updatedAt: "2026-11-20T09:00:00Z",
    },
  ],
})

export default function ReportIssueDemo() {
  return (
    <div className="flex items-center gap-6">
      <ReportIssue
        variant="button"
        onSubmit={onSubmit}
        loadMine={loadMine}
        appVersion="demo"
        lockVersion="1.0.0"
        signedIn
      />
      <ReportIssue variant="text" onSubmit={onSubmit} loadMine={loadMine} />
    </div>
  )
}
