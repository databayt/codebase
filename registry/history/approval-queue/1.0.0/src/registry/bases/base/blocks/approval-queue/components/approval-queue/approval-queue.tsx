"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { APPROVAL_DICTIONARY, type ApprovalLang, type ApprovalStrings } from "./dictionary"
import { decidable, filterRequests, formatWhen, needsReason, type Filters } from "./logic"
import { DECISIONS, fill, RequestDetail, VARIANT } from "./request-detail"
import type { ApprovalKind, ApprovalRequest, ApprovalStatus, Decision, DecisionRequest, DecisionResult } from "./types"
import { useApprovals, type BatchRow, type Outcome } from "./use-approvals"

export type ApprovalQueueProps = {
  requests: ApprovalRequest[]
  kinds: ApprovalKind[]
  /** The signed-in person's id. Their own requests cannot be decided. */
  me: string
  /** IANA name, for every date on screen. */
  timeZone: string
  onDecide: (request: DecisionRequest) => Promise<DecisionResult>
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ApprovalLang
  strings?: Partial<ApprovalStrings>
  className?: string
}

const STATUSES: ApprovalStatus[] = ["pending", "approved", "rejected", "returned"]
const selectClass = "h-11 min-w-0 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
const OUTCOME = { approve: "approved", reject: "rejected", return: "returned" } as const
/** What the server recorded. After a lost answer that may not be what was pressed. */
const recorded = (decision: Decision, status?: ApprovalStatus) => (status && status !== "pending" ? status : OUTCOME[decision])

export function ApprovalQueue({ requests, kinds, me, timeZone, onDecide, lang, strings, className }: ApprovalQueueProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...APPROVAL_DICTIONARY[locale], ...strings }
  const store = useApprovals(requests, me, onDecide)
  const [filters, setFilters] = React.useState<Filters>({ status: "pending", kind: "", search: "" })
  const [selected, setSelected] = React.useState("")
  const [reasons, setReasons] = React.useState<Record<string, string>>({})
  const [missing, setMissing] = React.useState("")
  const [checked, setChecked] = React.useState<ReadonlySet<string>>(new Set())
  const [batchReason, setBatchReason] = React.useState("")
  const [batchMissing, setBatchMissing] = React.useState<Decision | "">("")
  const [notice, setNotice] = React.useState("")

  const kindOf = (id: string) => kinds.find((kind) => kind.id === id)
  const visible = filterRequests(store.list, filters)
  const open = store.list.find((r) => r.id === selected)
  // Only what can be seen and decided counts: a hidden tick decides nothing.
  const picked = visible.filter((r) => checked.has(r.id) && decidable(r, me))

  const root = React.useRef<HTMLDivElement>(null)
  const detail = React.useRef<HTMLDivElement>(null)
  const wanted = React.useRef("")
  const held = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    let target = wanted.current
    wanted.current = ""
    // A control that left the page took the focus with it: keep it close by.
    const was = held.current
    if (!target && was && !was.isConnected && document.activeElement === document.body) {
      target = was.dataset.area === "batch" ? "[data-slot=approval-batch-title]" : "[data-slot=approval-heading]"
      held.current = null
    }
    if (!target) return
    // On a phone one of the two sides is hidden, and a hidden element takes no focus.
    const found = [target, "[data-slot=approval-title]"]
      .map((selector) => root.current?.querySelector<HTMLElement>(selector))
      .find((element) => element?.getClientRects().length)
    found?.focus()
  })

  // An answer may come much later: it reads the screen as it is then.
  const selectedNow = React.useRef(selected)
  const listNow = React.useRef(store.list)
  React.useEffect(() => {
    selectedNow.current = selected
    listNow.current = store.list
  })

  // Only what can still be acted on counts: text for a request that was
  // decided or removed elsewhere is nothing to lose.
  const leaving =
    store.busy.size > 0 ||
    !!store.batch?.running ||
    !!batchReason.trim() ||
    store.list.some((r) => r.status === "pending" && (store.unanswered.includes(r.id) || !!reasons[r.id]?.trim()))
  React.useEffect(() => {
    if (!leaving) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [leaving])

  function choose(id: string) {
    selectedNow.current = id
    setSelected(id)
    setNotice("")
    wanted.current = "[data-slot=approval-heading]"
  }

  function close() {
    wanted.current = `[data-row="${CSS.escape(selected)}"]`
    selectedNow.current = ""
    setSelected("")
  }

  const setReason = (id: string, value: string) => setReasons((all) => ({ ...all, [id]: value }))

  async function decide(request: ApprovalRequest, decision: Decision) {
    if (store.busy.has(request.id)) return
    const reason = (reasons[request.id] ?? "").trim()
    if (needsReason(kindOf(request.kind), decision) && !reason) {
      setMissing(request.id)
      wanted.current = "[data-slot=approval-reason]"
      return
    }
    setMissing("")
    setNotice("")
    // The order on screen at the press decides who is next.
    const order = visible.map((r) => r.id)
    const outcome = await store.decide(request.id, decision, reason)
    if (outcome?.type !== "done") {
      if (outcome && selectedNow.current !== request.id) setNotice([request.title, describe(outcome)].filter(Boolean).join(": "))
      return
    }
    setReason(request.id, "")
    setNotice(fill(t.done, { outcome: t[recorded(decision, outcome.request.status)], title: request.title }))
    if (selectedNow.current !== request.id) return
    const at = order.indexOf(request.id)
    const next = [...order.slice(at + 1), ...order.slice(0, Math.max(at, 0)).reverse()].find((id) => {
      const other = listNow.current.find((r) => r.id === id)
      return other && decidable(other, me)
    })
    if (!next) return
    const active = document.activeElement
    selectedNow.current = next
    setSelected(next)
    if (active === document.body || detail.current?.contains(active)) wanted.current = "[data-slot=approval-heading]"
  }

  const describe = (outcome: Outcome) => {
    if (outcome.type === "lost") return t.lost
    if (outcome.type === "refused") return outcome.error ?? t.refused
    const record = "request" in outcome ? outcome.request : undefined
    return record?.decision
      ? fill(t.decided, { outcome: t[record.decision.outcome], name: record.decision.by, when: formatWhen(record.decision.at, locale, timeZone) })
      : ""
  }

  function decideAll(decision: Decision) {
    if (store.batch?.running || !picked.length) return
    const reason = batchReason.trim()
    if (!reason && picked.some((r) => needsReason(kindOf(r.kind), decision))) {
      setBatchMissing(decision)
      wanted.current = "[data-slot=approval-batch-reason]"
      return
    }
    setBatchMissing("")
    setChecked(new Set())
    setBatchReason("")
    wanted.current = "[data-slot=approval-batch-title]"
    void store.send(decision, reason, picked.map((r): BatchRow => ({ id: r.id, title: r.title, state: "waiting" })), describe)
  }

  const patch = (next: Partial<Filters>) => setFilters((now) => ({ ...now, ...next }))
  const batch = store.batch
  const failed = batch?.rows.some((row) => row.state === "failed")
  const rowState = { waiting: t.waiting, done: "", failed: t.failed, skipped: t.skipped }

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="approval-queue"
      onFocusCapture={(event) => {
        held.current = event.target as HTMLElement
      }}
      className={cn("flex w-full flex-col gap-3 p-4 text-start text-foreground", className)}
    >
      <div data-slot="approval-title" tabIndex={-1} className="text-lg font-semibold outline-none focus-visible:underline">
        {t.title}
      </div>
      <div role="status" data-slot="approval-notice" className={notice ? "text-sm font-medium" : "sr-only"}>
        {notice}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className={cn("flex min-w-0 flex-col gap-2", selected && "max-lg:hidden")}>
          <Input type="search" className="h-11" value={filters.search} aria-label={t.search} placeholder={t.search} onChange={(e) => patch({ search: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <select name="status" aria-label={t.status} className={selectClass} value={filters.status} onChange={(e) => patch({ status: STATUSES.find((s) => s === e.target.value) ?? "" })}>
              <option value="">{t.any}</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t[status]}
                </option>
              ))}
            </select>
            <select name="kind" aria-label={t.kind} className={selectClass} value={filters.kind} onChange={(e) => patch({ kind: e.target.value })}>
              <option value="">{t.anyKind}</option>
              {kinds.map((kind) => (
                <option key={kind.id} value={kind.id}>
                  {kind.name}
                </option>
              ))}
            </select>
          </div>

          {picked.length ? (
            <div data-slot="approval-bulk" className="flex flex-col gap-2 rounded-lg border-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold">{fill(t.selected, { n: picked.length })}</div>
                <Button type="button" variant="ghost" data-area="batch" className="h-10" onClick={() => setChecked(new Set())}>
                  {t.clear}
                </Button>
              </div>
              <Textarea data-slot="approval-batch-reason" rows={2} maxLength={1000} value={batchReason} aria-label={t.reason} placeholder={t.reason} aria-invalid={!!batchMissing && !batchReason.trim()} onChange={(e) => setBatchReason(e.target.value)} />
              {batchMissing && !batchReason.trim() ? (
                <div role="alert" className="text-sm text-destructive">
                  {t.reasonNeeded}
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {DECISIONS.map((decision) => (
                  <Button key={decision} type="button" variant={VARIANT[decision]} data-area="batch" data-batch={decision} className="h-11 flex-1" aria-disabled={!!batch?.running} onClick={() => decideAll(decision)}>
                    {t[decision]}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          {batch ? (
            <div data-slot="approval-results" className="flex flex-col gap-2 rounded-lg bg-muted p-3">
              <div data-slot="approval-batch-title" tabIndex={-1} className="font-semibold outline-none focus-visible:underline">
                {t.results}
              </div>
              <ul role="status" className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                {batch.rows.map((row) => (
                  <li key={row.id} data-result={row.state} className="m-0 break-words">
                    <bdi className="font-medium">{row.title}</bdi>: <span className={row.state === "failed" ? "text-destructive" : undefined}>{row.state === "done" ? t[recorded(batch.decision, row.status)] : rowState[row.state]}</span>
                    {row.note && row.state !== "done" ? <span className="block text-muted-foreground">{row.note}</span> : null}
                  </li>
                ))}
              </ul>
              {batch.running ? null : (
                <div className="flex flex-wrap gap-2">
                  {failed ? (
                    <Button type="button" variant="outline" data-area="batch" data-slot="approval-retry" className="h-11" onClick={() => void store.send(batch.decision, batch.reason, batch.rows, describe)}>
                      {t.retry}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11"
                    onClick={() => {
                      wanted.current = "[data-slot=approval-title]"
                      store.closeBatch()
                    }}
                  >
                    {t.close}
                  </Button>
                </div>
              )}
            </div>
          ) : null}

          {visible.length ? (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {visible.map((request) => (
                <li key={request.id} className={cn("m-0 flex items-start gap-1 rounded-lg border", request.id === selected && "border-primary bg-muted")}>
                  <span className="flex size-11 shrink-0 items-center justify-center">
                    {decidable(request, me) ? (
                      <input
                        type="checkbox"
                        className="size-5 accent-primary"
                        aria-label={fill(t.select, { title: request.title })}
                        checked={checked.has(request.id)}
                        onChange={(e) => {
                          const on = e.target.checked
                          setChecked((all) => {
                            const next = new Set(all)
                            if (on) next.add(request.id)
                            else next.delete(request.id)
                            return next
                          })
                        }}
                      />
                    ) : null}
                  </span>
                  <button type="button" data-row={request.id} aria-current={request.id === selected || undefined} onClick={() => choose(request.id)} className="min-w-0 flex-1 rounded-lg py-2 pe-3 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    <span className="block font-medium break-words">
                      <bdi>{request.title}</bdi>
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {[kindOf(request.kind)?.name, request.requester.name, formatWhen(request.submittedAt, locale, timeZone)].filter(Boolean).map((part, i) => (
                        <React.Fragment key={i}>
                          {i ? " · " : null}
                          <bdi>{part}</bdi>
                        </React.Fragment>
                      ))}
                    </span>
                    {request.status !== "pending" ? <span className="text-xs font-medium">{t[request.status]}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{t.none}</div>
          )}
        </div>

        <div ref={detail} data-slot="approval-detail" className={cn("min-w-0 rounded-xl border bg-card p-4 text-card-foreground", !selected && "max-lg:hidden")}>
          {selected ? (
            <Button type="button" variant="ghost" className="mb-2 h-10 gap-2 lg:hidden" onClick={close}>
              <ArrowLeft aria-hidden className="rtl:rotate-180" />
              {t.back}
            </Button>
          ) : null}
          {open ? (
            <RequestDetail
              key={open.id}
              request={open}
              kind={kindOf(open.kind)}
              me={me}
              timeZone={timeZone}
              lang={locale}
              t={t}
              busy={store.busy.has(open.id)}
              problem={store.problems[open.id]}
              reason={reasons[open.id] ?? ""}
              missing={missing === open.id}
              onReason={(value) => setReason(open.id, value)}
              onDecide={(decision) => void decide(open, decision)}
            />
          ) : (
            <div data-slot="approval-heading" tabIndex={-1} className="py-8 text-center text-sm text-muted-foreground outline-none">
              {selected ? t.missing : t.choose}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
