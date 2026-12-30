"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Bell, Printer } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { PAYMENT_PLAN_DICTIONARY, type PaymentPlanLang, type PaymentPlanStrings } from "./dictionary"
import { currencyDigits, formatDay, formatMoney, newKey, todayIn } from "./money"
import { PaymentForm, type PaymentInput } from "./payment-form"
import { byDue, leftOf, statusOf, summarize, type Plan } from "./plan"
import { PlanEditor, type ScheduleRow } from "./plan-editor"
import { Statement } from "./statement"
import { useKeepFocus } from "./use-keep-focus"

/** Store `idempotencyKey` with the record: a repeat must answer as the first did. */
type Keyed = { idempotencyKey: string; planId: string }
export type PaymentRequest = Keyed & PaymentInput
export type ScheduleRequest = Keyed & { version: number; instalments: ScheduleRow[] }
export type ReminderRequest = Keyed & { instalmentId: string }
/** `plan` is the plan as your server now holds it. */
export type PlanResult = { ok: true; plan: Plan } | { ok: false; error?: string; plan?: Plan }
export type ReminderResult = { ok: true } | { ok: false; error?: string }

export type PaymentPlanProps = {
  plan: Plan
  /** ISO 4217 code. */
  currency: string
  /** IANA name, such as "Africa/Cairo". It decides which day is today. */
  timeZone: string
  /** Leave out to hide payment recording. */
  recordPayment?: (payment: PaymentRequest) => Promise<PlanResult>
  /** Leave out to hide the schedule editor. */
  saveSchedule?: (schedule: ScheduleRequest) => Promise<PlanResult>
  /** Leave out to hide reminders. */
  sendReminder?: (reminder: ReminderRequest) => Promise<ReminderResult>
  payer?: string
  issuer?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: PaymentPlanLang
  strings?: Partial<PaymentPlanStrings>
  className?: string
}

/** Another plan starts afresh, and late answers about the old one are dropped. */
export function PaymentPlan(props: PaymentPlanProps) {
  return <PlanView key={props.plan.id} {...props} />
}

const never = () => () => {}
type Reminder = { busy?: boolean; sent?: boolean; error?: string }

function PlanView({
  plan: given,
  currency,
  timeZone,
  recordPayment,
  saveSchedule,
  sendReminder,
  payer,
  issuer,
  lang,
  strings,
  className,
}: PaymentPlanProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...PAYMENT_PLAN_DICTIONARY[locale], ...strings }
  const money = (value: number) => formatMoney(value, currency, locale)
  const places = currencyDigits(currency)
  // Empty on the server, so that no clock is read while rendering there.
  const today = React.useSyncExternalStore(never, () => todayIn(timeZone), () => "")

  const [answer, setAnswer] = React.useState<Plan | null>(null)
  // The newer of what the app passed in and what the server answered since.
  const plan = answer && answer.id === given.id && answer.version > given.version ? answer : given
  const figures = summarize(plan)
  const rows = byDue(plan.instalments)

  const [mode, setMode] = React.useState<"" | "pay" | "edit">("")
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState("")
  const [announce, setAnnounce] = React.useState("")
  const [reminders, setReminders] = React.useState<Record<string, Reminder>>({})
  const sending = React.useRef(false)
  const reminding = React.useRef(new Set<string>())
  useKeepFocus(busy || Object.values(reminders).some((reminder) => reminder.busy))
  const attempt = React.useRef<{ sig: string; key: string } | null>(null)
  const reminderKeys = React.useRef(new Map<string, string>())

  const buttons = React.useRef<HTMLDivElement>(null)
  const closed = React.useRef("")
  React.useEffect(() => {
    if (mode || !closed.current) return
    // The last payment takes its own button away.
    const row = buttons.current
    ;(row?.querySelector<HTMLElement>(`[data-open=${closed.current}]`) ?? row?.querySelector("button"))?.focus()
    closed.current = ""
  }, [mode])

  function open(next: typeof mode) {
    closed.current = next ? "" : mode
    setFailure("")
    setMode(next)
  }

  const say = (text: string) =>
    // A repeat of the same text would not be read again.
    setAnnounce((said) => text + (said.endsWith(" ") ? "" : " "))

  /** One change to the plan at a time, with the same key while its content is the same. */
  async function write(content: unknown, call: (key: string) => Promise<PlanResult>, done: string) {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setFailure("")
    const sig = JSON.stringify(content)
    if (attempt.current?.sig !== sig) attempt.current = { sig, key: newKey() }
    let result: PlanResult
    try {
      result = await call(attempt.current.key)
    } catch {
      result = { ok: false }
    }
    sending.current = false
    setBusy(false)
    const next = result.plan
    if (next) setAnswer((old) => (old && old.version > next.version ? old : next))
    if (!result.ok) return setFailure(result.error || t.failed)
    attempt.current = null
    say(done)
    closed.current = mode
    setMode("")
  }

  async function remind(instalmentId: string) {
    if (!sendReminder || reminding.current.has(instalmentId) || reminders[instalmentId]?.sent) return
    reminding.current.add(instalmentId)
    const set = (state: Reminder) => setReminders((all) => ({ ...all, [instalmentId]: state }))
    set({ busy: true })
    let key = reminderKeys.current.get(instalmentId)
    if (!key) reminderKeys.current.set(instalmentId, (key = newKey()))
    let result: ReminderResult
    try {
      result = await sendReminder({ idempotencyKey: key, planId: plan.id, instalmentId })
    } catch {
      result = { ok: false }
    }
    reminding.current.delete(instalmentId)
    set(result.ok ? { sent: true } : { error: result.error || t.remindFailed })
  }

  const badge = {
    paid: [t.statusPaid, "bg-muted text-muted-foreground"],
    overdue: [t.statusOverdue, "border-destructive text-destructive"],
    due: [t.statusDue, "border-primary bg-primary text-primary-foreground"],
    partly: [t.statusPartly, "border-primary"],
    upcoming: [t.statusUpcoming, "text-muted-foreground"],
  }
  const ratio = figures.total ? Math.min(figures.paid / figures.total, 1) : 0

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="payment-plan"
      className={cn("w-full bg-background text-start text-foreground", className)}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-5 p-4">
        <span role="status" className="sr-only">
          {announce}
        </span>
        <div>
          <h2 className="m-0 text-2xl font-bold text-foreground">{t.title}</h2>
          {payer && <div className="break-words text-muted-foreground">{payer}</div>}
        </div>

        <dl data-slot="plan-summary" className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [t.total, money(figures.total), ""],
            [t.paid, money(figures.paid), ""],
            [t.left, money(figures.left), ""],
            [t.next, figures.next ? money(leftOf(figures.next)) : t.nothingNext, figures.next ? formatDay(figures.next.due, locale) : ""],
          ].map(([label, value, note]) => (
            <div key={label} className="min-w-0 rounded-xl border bg-card p-3">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="m-0 text-lg font-semibold break-words">
                <bdi>{value}</bdi>
                {note && <span className="block text-sm font-normal text-muted-foreground">{note}</span>}
              </dd>
            </div>
          ))}
        </dl>
        <div
          role="progressbar"
          aria-label={t.progress.replace("{paid}", money(figures.paid)).replace("{total}", money(figures.total))}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.floor(ratio * 100)}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full bg-primary transition-all motion-reduce:transition-none" style={{ width: `${ratio * 100}%` }} />
        </div>

        <div ref={buttons} className="flex flex-wrap gap-2 empty:hidden">
          {mode === "" && (
            <>
              {recordPayment && figures.left > 0 && rows.length > 0 && (
                <Button type="button" data-open="pay" className="h-11" onClick={() => open("pay")}>
                  {t.record}
                </Button>
              )}
              {saveSchedule && (
                <Button type="button" data-open="edit" variant="outline" className="h-11" onClick={() => open("edit")}>
                  {t.editPlan}
                </Button>
              )}
              <Button type="button" variant="ghost" className="h-11" onClick={() => window.print()}>
                <Printer aria-hidden />
                {t.print}
              </Button>
            </>
          )}
        </div>

        {mode === "pay" && recordPayment && (
          <PaymentForm
            plan={plan}
            start={{ amount: "", instalmentId: "", date: today, method: "", reference: "" }}
            places={places}
            busy={busy}
            failure={failure}
            lang={locale}
            money={money}
            t={t}
            onCancel={() => open("")}
            onSubmit={(input) =>
              write(
                // Without the allocation: when an answer was lost and the plan then
                // shows the payment, trying again must not pay a second time.
                ["pay", { ...input, shownAllocation: undefined }],
                (idempotencyKey) => recordPayment({ ...input, idempotencyKey, planId: plan.id }),
                t.recorded.replace("{amount}", money(input.amount))
              )
            }
          />
        )}
        {mode === "edit" && saveSchedule && (
          <PlanEditor
            plan={plan}
            places={places}
            busy={busy}
            failure={failure}
            lang={locale}
            money={money}
            t={t}
            onCancel={() => open("")}
            onSave={(instalments) =>
              write(
                ["schedule", instalments],
                (idempotencyKey) =>
                  saveSchedule({ idempotencyKey, planId: plan.id, version: plan.version, instalments }),
                t.saved
              )
            }
          />
        )}

        <div>
          <div className="mb-2 font-semibold">{t.schedule}</div>
          {rows.length === 0 && <div className="text-muted-foreground">{t.noSchedule}</div>}
          <ul className="m-0 list-none divide-y rounded-xl border p-0 empty:hidden">
            {rows.map((row, i) => {
              const status = statusOf(row, today)
              const reminder = reminders[row.id] ?? {}
              return (
                <li key={row.id} data-row={row.id} className="m-0 flex flex-col gap-2 p-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{t.number.replace("{n}", String(i + 1))}</div>
                      <div className="text-sm text-muted-foreground">{formatDay(row.due, locale)}</div>
                    </div>
                    <span data-status={status} className={cn("rounded-full border px-2 py-0.5 text-xs font-medium", badge[status][1])}>
                      {badge[status][0]}
                    </span>
                    <div className="text-end">
                      <bdi className="font-semibold">{money(row.amount)}</bdi>
                      {row.paid > 0 && leftOf(row) > 0 && (
                        <div className="text-sm text-muted-foreground">
                          {t.paidSoFar.replace("{amount}", money(row.paid))}
                        </div>
                      )}
                    </div>
                  </div>
                  {status === "overdue" && sendReminder && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="button" variant="outline" className="h-11 aria-disabled:opacity-50" disabled={reminder.busy} aria-disabled={reminder.sent || undefined} onClick={() => remind(row.id)}>
                        <Bell aria-hidden />
                        {reminder.busy ? t.reminding : reminder.sent ? t.reminded : t.remind}
                      </Button>
                      {reminder.error && (
                        <span role="alert" className="text-sm break-words text-destructive">
                          {reminder.error}
                        </span>
                      )}
                      <span role="status" className="sr-only">
                        {reminder.sent ? t.reminded : ""}
                      </span>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <Statement plan={plan} payer={payer} issuer={issuer} today={today} lang={locale} money={money} t={t} />
    </div>
  )
}
