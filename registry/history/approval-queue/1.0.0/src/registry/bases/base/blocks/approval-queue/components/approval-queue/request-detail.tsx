"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import type { ApprovalStrings } from "./dictionary"
import { decidable, formatWhen, needsReason, safeHref } from "./logic"
import type { ApprovalKind, ApprovalRequest, Decision } from "./types"
import type { Problem } from "./use-approvals"

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all))

export const DECISIONS: Decision[] = ["approve", "return", "reject"]
export const VARIANT = { approve: "default", return: "outline", reject: "destructive" } as const

type Props = {
  request: ApprovalRequest
  kind?: ApprovalKind
  me: string
  timeZone: string
  lang: string
  t: ApprovalStrings
  busy: boolean
  problem?: Problem
  reason: string
  missing: boolean
  onReason: (value: string) => void
  onDecide: (decision: Decision) => void
}

const heading = "m-0 text-sm font-semibold text-muted-foreground"

export function RequestDetail({ request, kind, me, timeZone, lang, t, busy, problem, reason, missing, onReason, onDecide }: Props) {
  const required = React.useId()
  const open = decidable(request, me)
  const when = (value: string) => formatWhen(value, lang, timeZone)
  const { decision, facts, attachments, history, steps } = request
  const invalid = missing && !reason.trim()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div data-slot="approval-heading" role="heading" aria-level={2} tabIndex={-1} className="text-xl font-semibold break-words outline-none focus-visible:underline">
          <bdi>{request.title}</bdi>
        </div>
        <div className="text-sm text-muted-foreground">
          {[kind?.name, fill(t.by, { name: request.requester.name }), fill(t.sent, { when: when(request.submittedAt) })]
            .filter(Boolean)
            .map((part, i) => (
              <React.Fragment key={i}>
                {i ? " · " : null}
                <bdi>{part}</bdi>
              </React.Fragment>
            ))}
        </div>
        <span data-slot="approval-status" className="w-fit rounded-full border px-2 py-0.5 text-xs font-medium">
          {t[request.status]}
        </span>
      </div>

      {problem?.type === "beaten" ? (
        <div role="alert" className="rounded-lg border-2 border-destructive p-3 text-sm font-medium">
          {t.beaten}
        </div>
      ) : null}
      {decision && request.status !== "pending" ? (
        <div data-slot="approval-decision" className="rounded-lg bg-muted p-3 text-sm">
          <div className="font-semibold">{fill(t.decided, { outcome: t[decision.outcome], name: decision.by, when: when(decision.at) })}</div>
          {decision.reason ? <div dir="auto" className="break-words">{decision.reason}</div> : null}
        </div>
      ) : null}

      {facts?.length ? (
        <dl className="m-0 grid gap-x-4 gap-y-2 sm:grid-cols-2" aria-label={t.details}>
          {facts.map((fact, i) => (
            <div key={i} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{fact.label}</dt>
              <dd className="m-0 font-medium break-words">
                <bdi>{fact.value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {attachments?.length ? (
        <div className="flex flex-col gap-1">
          <div className={heading}>{t.files}</div>
          <ul className="m-0 list-none p-0">
            {attachments.map((file, i) => {
              const href = safeHref(file.url)
              return (
                <li key={i} className="m-0 break-words">
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <bdi>{file.name}</bdi>
                    </a>
                  ) : (
                    <span className="text-muted-foreground">
                      <bdi>{file.name}</bdi> ({t.blocked})
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {history?.length ? (
        <div className="flex flex-col gap-1">
          <div className={heading}>{t.history}</div>
          <ol className="m-0 flex list-none flex-col gap-2 border-s-2 p-0 ps-3">
            {history.map((entry) => (
              <li key={entry.id} className="m-0 text-sm">
                <div>
                  <bdi className="font-medium">{entry.by}</bdi> · {entry.action}
                </div>
                <div className="text-xs text-muted-foreground">{when(entry.at)}</div>
                {entry.note ? <div dir="auto" className="break-words">{entry.note}</div> : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {steps?.length && request.status === "pending" ? (
        <div className="flex flex-col gap-1">
          <div className={heading}>{t.next}</div>
          <ol className="m-0 list-decimal ps-5 text-sm">
            {steps.map((step) => (
              <li key={step.id} className="m-0">
                <bdi>{step.by}</bdi>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {request.status !== "pending" ? null : !open ? (
        <div data-slot="approval-closed" className="rounded-lg bg-muted p-3 text-sm">
          {request.requester.id === me ? t.own : t.notYours}
        </div>
      ) : (
        <div className="flex flex-col gap-2 border-t pt-3">
          <Textarea
            data-slot="approval-reason"
            rows={2}
            maxLength={1000}
            value={reason}
            readOnly={busy}
            aria-label={t.reason}
            placeholder={t.reason}
            aria-invalid={invalid}
            onChange={(event) => onReason(event.target.value)}
          />
          {invalid ? (
            <div role="alert" className="text-sm text-destructive">
              {t.reasonNeeded}
            </div>
          ) : null}
          {problem?.type === "lost" || problem?.type === "refused" ? (
            <div role="alert" className="text-sm font-medium text-destructive">
              {problem.type === "lost" ? t.lost : `${t.refused} ${problem.error ?? ""}`}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {DECISIONS.map((decision) => (
              <Button key={decision} type="button" variant={VARIANT[decision]} className="h-11 min-w-28 flex-1 sm:flex-none" data-decision={decision} aria-disabled={busy} aria-describedby={needsReason(kind, decision) ? required : undefined} onClick={() => onDecide(decision)}>
                {t[decision]}
              </Button>
            ))}
          </div>
          <span id={required} className="sr-only">{t.reasonNeeded}</span>
          <div role="status" className="text-sm text-muted-foreground">{busy ? t.working : ""}</div>
        </div>
      )}
    </div>
  )
}
