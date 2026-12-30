"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, Bookmark, BookmarkCheck } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { ApplyForm, fill, selectClass } from "./apply-form"
import { BOARD_DICTIONARY, type BoardLang, type BoardStrings } from "./dictionary"
import { contentOf, EMPTY_QUERY, formatDay, isEmptyQuery, safeHref } from "./logic"
import type { Application, ApplyRequest, ApplyResult, Choice, Opening, Page, Query, SaveResult, UploadRequest, UploadResult } from "./types"
import { useApply, type Fields } from "./use-apply"
import { useSearch, type SearchFn } from "./use-search"

export type JobBoardProps = {
  /** The first page, with no filters. */
  initial: Page
  places?: Choice[]
  types?: Choice[]
  applications?: Application[]
  /** Prefills the contact fields. */
  applicant?: Partial<Fields>
  timeZone: string
  onSearch: SearchFn
  onSave: (request: { openingId: string; saved: boolean }) => Promise<SaveResult>
  onUpload: (request: UploadRequest) => Promise<UploadResult>
  onApply: (request: ApplyRequest) => Promise<ApplyResult>
  maxBytes?: number
  /** Defaults to the `[lang]` route param, then English. */
  lang?: BoardLang
  strings?: Partial<BoardStrings>
  className?: string
}

export function JobBoard({ initial, places = [], types = [], applications = [], applicant, timeZone, onSearch, onSave, onUpload, onApply, maxBytes = 5_000_000, lang, strings, className }: JobBoardProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...BOARD_DICTIONARY[locale], ...strings }
  const found = useSearch(initial, onSearch)
  const forms = useApply(applications, onUpload, onApply)
  const [query, setQuery] = React.useState<Query>(EMPTY_QUERY)
  const [tab, setTab] = React.useState<"openings" | "mine">("openings")
  const [chosen, setChosen] = React.useState<Opening | null>(null)
  const [typed, setTyped] = React.useState<Fields>({ name: applicant?.name ?? "", email: applicant?.email ?? "", phone: applicant?.phone ?? "" })
  const [notice, setNotice] = React.useState("")
  /** A save choice made here, standing while the app still says what it said then. */
  const [marks, setMarks] = React.useState<Record<string, { value: boolean; base: boolean }>>({})
  const [saveError, setSaveError] = React.useState("")
  const saving = React.useRef(new Set<string>())

  // The newest copy of the chosen opening; the last seen one when it left the list.
  const opening = chosen ? (found.openings.find((o) => o.id === chosen.id) ?? chosen) : null
  const stale = found.openings.filter((o) => marks[o.id] && marks[o.id].base !== !!o.saved)
  // A choice the app's data has moved past is dropped, so it cannot come back later.
  if (stale.length) setMarks((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !stale.some((o) => o.id === id))))
  const isSaved = (o: Opening) => (marks[o.id]?.base === !!o.saved ? marks[o.id].value : !!o.saved)
  const mine = [...applications, ...Object.values(forms.sent).filter((s) => !applications.some((a) => a.openingId === s.openingId))]
  const applicationFor = (id: string) => mine.find((a) => a.openingId === id)
  const isClosed = (o: Opening) => !!o.closed || forms.shut[o.id] === contentOf(o)
  const typeName = (id?: string) => types.find((x) => x.id === id)?.name

  async function toggle(o: Opening) {
    if (saving.current.has(o.id)) return
    saving.current.add(o.id)
    const base = !!o.saved
    const before = marks[o.id]
    const value = !isSaved(o)
    const mark = (next?: { value: boolean; base: boolean }) =>
      setMarks((all) => {
        const copy = { ...all }
        if (next) copy[o.id] = next
        else delete copy[o.id]
        return copy
      })
    mark({ value, base })
    setSaveError("")
    let result: SaveResult
    try {
      result = await onSave({ openingId: o.id, saved: value })
    } catch {
      result = { ok: false }
    }
    saving.current.delete(o.id)
    if (result.ok) return mark({ value: result.saved, base })
    mark(before)
    setSaveError(`${o.title}: ${t.saveFailed} ${result.error ?? ""}`)
  }

  const root = React.useRef<HTMLDivElement>(null)
  const wanted = React.useRef("")
  const held = React.useRef<Element | null>(null)
  React.useEffect(() => {
    let target = wanted.current
    wanted.current = ""
    // A control that left the page took the focus with it: keep it close by.
    if (!target && held.current && !held.current.isConnected && document.activeElement === document.body) {
      target = "[data-slot=board-heading]"
      held.current = null
    }
    if (!target) return
    // On a phone one of the two sides is hidden, and a hidden element takes no focus.
    const element = [target, "[data-slot=board-title]"].map((s) => root.current?.querySelector<HTMLElement>(s)).find((e) => e?.getClientRects().length)
    element?.focus()
  })

  async function send(o: Opening) {
    setNotice("")
    const fields = { name: typed.name.trim(), email: typed.email.trim(), phone: typed.phone.trim() }
    const result = await forms.apply(o, fields)
    if (!result) return
    const say = (text: string) => setNotice(fill(text, { title: o.title }))
    if (result === "lost") return setNotice(fill(t.notSent, { title: o.title, why: t.lost }))
    if (result.ok) say(t.sent)
    else if (result.reason === "already") say(t.already)
    else if (result.reason === "closed") say(t.wasClosed)
    else setNotice(fill(t.notSent, { title: o.title, why: result.error ?? "" }))
  }

  const unsaved =
    forms.sending.size > 0 ||
    Object.entries(forms.drafts).some(([id, d]) => !applicationFor(id) && (!!d.note.trim() || d.file?.state === "sending" || Object.values(d.answers).some((a) => a.trim())))
  React.useEffect(() => {
    if (!unsaved) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [unsaved])

  function open(o: Opening) {
    setChosen(o)
    setNotice("")
    wanted.current = "[data-slot=board-heading]"
  }

  function filter(change: Partial<Query>, now: boolean) {
    const next = { ...query, ...change }
    setQuery(next)
    if (now) void found.search({ ...next, search: next.search.trim() })
  }

  const meta = (o: Opening) => [o.organisation, o.place, typeName(o.type), o.remote ? t.remoteTag : ""].filter(Boolean)
  const line = (parts: (string | undefined)[]) =>
    parts.map((part, i) => (
      <React.Fragment key={i}>
        {i ? " · " : null}
        <bdi>{part}</bdi>
      </React.Fragment>
    ))

  const saveButton = (o: Opening, compact: boolean) => {
    const on = isSaved(o)
    const Icon = on ? BookmarkCheck : Bookmark
    return (
      <Button type="button" variant={compact ? "ghost" : "outline"} className={compact ? "size-11" : "h-11 gap-2"} data-save={o.id} aria-pressed={on} aria-label={`${t.save}: ${o.title}`} onClick={() => void toggle(o)}>
        <Icon aria-hidden />
        {compact ? null : on ? t.saved : t.save}
      </Button>
    )
  }

  function detail(o: Opening) {
    const application = applicationFor(o.id)
    const outside = o.applyUrl ? safeHref(o.applyUrl) : null
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div data-slot="board-heading" role="heading" aria-level={2} tabIndex={-1} className="text-xl font-semibold break-words outline-none focus-visible:underline">
              <bdi>{o.title}</bdi>
            </div>
            <div className="text-sm text-muted-foreground">{line(meta(o))}</div>
          </div>
          {saveButton(o, false)}
        </div>
        {o.facts?.length ? (
          <dl className="m-0 grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {o.facts.map((fact, i) => (
              <div key={i} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                <dd className="m-0 font-medium break-words">
                  <bdi>{fact.value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        <div data-slot="board-description" dir="auto" className="break-words whitespace-pre-wrap">{o.description}</div>
        {application ? (
          <div data-slot="board-applied" className="rounded-lg bg-muted p-3 text-sm font-medium">
            {fill(t.applied, { date: formatDay(application.sentAt, locale, timeZone), status: application.status })}
          </div>
        ) : isClosed(o) ? (
          <div data-slot="board-closed" className="rounded-lg bg-muted p-3 text-sm font-medium">{t.closed}</div>
        ) : o.applyUrl ? (
          outside && !outside.startsWith("mailto:") ? (
            <div className="flex flex-col items-start gap-2 border-t pt-3">
              <div className="text-sm text-muted-foreground">{t.outsideNote}</div>
              <a href={outside} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants(), "h-11")}>{t.outside}</a>
            </div>
          ) : (
            <div role="alert" className="text-sm text-destructive">{t.blocked}</div>
          )
        ) : (
          <ApplyForm
            key={o.id}
            opening={o}
            t={t}
            fields={typed}
            draft={forms.drafts[o.id]}
            busy={forms.sending.has(o.id)}
            problem={forms.problems[o.id]}
            maxBytes={maxBytes}
            onFields={setTyped}
            onDraft={(change) => forms.patch(o.id, change)}
            onFile={(file) => void forms.upload(o.id, file)}
            onRemoveFile={() => forms.stopUpload(o.id)}
            onSend={() => void send(o)}
          />
        )}
      </div>
    )
  }

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="job-board"
      onFocusCapture={(event) => {
        held.current = event.target
      }}
      className={cn("flex w-full flex-col gap-3 p-4 text-start text-foreground", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div data-slot="board-title" tabIndex={-1} className="text-lg font-semibold outline-none focus-visible:underline">{t.title}</div>
        <div role="group" aria-label={t.title} className="flex gap-1">
          {(["openings", "mine"] as const).map((value) => (
            <Button key={value} type="button" variant={tab === value ? "secondary" : "ghost"} className="h-11" data-tab={value} aria-pressed={tab === value} onClick={() => setTab(value)}>
              {value === "openings" ? t.title : t.mine}
            </Button>
          ))}
        </div>
      </div>
      <div role="status" data-slot="board-notice" className={notice ? "text-sm font-medium" : "sr-only"}>{notice}</div>
      {saveError ? <div role="alert" data-slot="board-save-error" className="text-sm font-medium text-destructive">{saveError}</div> : null}

      {tab === "mine" ? (
        mine.length ? (
          <ul data-slot="board-mine" className="m-0 flex list-none flex-col gap-2 p-0">
            {mine.map((a) => (
              <li key={a.id} className="m-0 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="min-w-0">
                  <div className="font-medium break-words">
                    <bdi>{a.title}</bdi>
                  </div>
                  <div className="text-xs text-muted-foreground">{fill(t.sentOn, { date: formatDay(a.sentAt, locale, timeZone) })}</div>
                </div>
                <span className="rounded-full border px-2 py-0.5 text-xs font-medium">
                  <bdi>{a.status}</bdi>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{t.noApplications}</div>
        )
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className={cn("flex min-w-0 flex-col gap-2", opening && "max-lg:hidden")}>
            <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); filter({}, true) }}>
              <Input type="search" className="h-11" maxLength={100} value={query.search} aria-label={t.search} placeholder={t.search} onChange={(e) => filter({ search: e.target.value }, false)} />
              <Button type="submit" className="h-11">{t.go}</Button>
            </form>
            <div className="grid grid-cols-2 gap-2">
              {([["place", places, t.place, t.anyPlace], ["type", types, t.type, t.anyType]] as const).map(([name, list, label, any]) => (
                <select key={name} name={name} aria-label={label} className={selectClass} value={query[name]} onChange={(e) => filter({ [name]: e.target.value }, true)}>
                  <option value="">{any}</option>
                  {list.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="remote" className="size-5 accent-primary" checked={query.remote} onChange={(e) => filter({ remote: e.target.checked }, true)} />
                {t.remote}
              </label>
              {isEmptyQuery(query) ? null : (
                <Button type="button" variant="ghost" className="h-11" data-act="clear" onClick={() => { wanted.current = "[data-slot=board-title]"; filter(EMPTY_QUERY, true) }}>{t.clear}</Button>
              )}
            </div>
            <div role="status" data-slot="board-count" className="text-sm text-muted-foreground">
              {found.loading === "search" ? t.loading : fill(t.count, { n: found.openings.length })}
            </div>
            {found.failed ? (
              <div role="alert" className="flex flex-col items-start gap-2 rounded-lg border-2 border-destructive p-3 text-sm">
                {found.failed.kind === "search" ? t.searchFailed : t.moreFailed} {found.failed.error}
                <Button type="button" variant="outline" className="h-11" data-act="retry-search" onClick={() => { wanted.current = "[data-slot=board-title]"; void found.retry() }}>{t.retry}</Button>
              </div>
            ) : null}
            {found.openings.length ? (
              <ul data-slot="board-list" aria-busy={!!found.loading} className="m-0 flex list-none flex-col gap-1 p-0">
                {found.openings.map((o) => (
                  <li key={o.id} className={cn("m-0 flex items-start gap-1 rounded-lg border", o.id === opening?.id && "border-primary bg-muted")}>
                    <button type="button" data-row={o.id} aria-current={o.id === opening?.id || undefined} onClick={() => open(o)} className="min-w-0 flex-1 rounded-lg p-3 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <span className="block font-medium break-words">
                        <bdi>{o.title}</bdi>
                      </span>
                      <span className="block text-xs text-muted-foreground">{line(meta(o))}</span>
                      {o.summary ? <span dir="auto" className="block text-sm break-words">{o.summary}</span> : null}
                      {applicationFor(o.id) || isClosed(o) ? (
                        <span className="mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-medium">{applicationFor(o.id) ? t.appliedShort : t.closedShort}</span>
                      ) : null}
                    </button>
                    {saveButton(o, true)}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{t.none}</div>
            )}
            {found.next ? (
              <Button type="button" variant="outline" className="h-11" data-act="more" aria-disabled={!!found.loading} onClick={() => void found.showMore()}>{t.more}</Button>
            ) : null}
          </div>
          <div data-slot="board-detail" className={cn("min-w-0 rounded-xl border bg-card p-4 text-card-foreground", !opening && "max-lg:hidden")}>
            {opening ? (
              <>
                <Button type="button" variant="ghost" className="mb-2 h-10 gap-2 lg:hidden" data-act="back" onClick={() => { wanted.current = `[data-row="${CSS.escape(opening.id)}"]`; setChosen(null) }}>
                  <ArrowLeft aria-hidden className="rtl:rotate-180" />
                  {t.back}
                </Button>
                {detail(opening)}
              </>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">{t.choose}</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
