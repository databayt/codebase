"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, ScanLine } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { Count, type CountSession } from "./count"
import { INVENTORY_DICTIONARY, type InventoryLang, type InventoryStrings } from "./dictionary"
import { ItemView, SELECT, type Draft } from "./item-view"
import { formatQuantity, newKey, parseQuantity } from "./quantity"
import {
  amountAt,
  filterItems,
  findByCode,
  latest,
  scannedItem,
  statusOf,
  type HistoryResult,
  type RecordResult,
  type StockChange,
  type StockItem,
  type StockPlace,
  type StockState,
} from "./stock"
import { useKeepFocus } from "./use-keep-focus"

export type InventoryProps = {
  items: StockItem[]
  places: StockPlace[]
  /** Records one change and answers with the item's amounts as they now are. */
  record: (change: StockChange) => Promise<RecordResult>
  loadHistory: (itemId: string) => Promise<HistoryResult>
  /** IANA name, such as "Africa/Cairo". History times are shown in it. */
  timeZone: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: InventoryLang
  strings?: Partial<InventoryStrings>
  className?: string
}

const FILTERS = ["all", "low", "out"] as const
// Everything in a change that makes it a different change.
type Content = { type: StockChange["type"]; placeId: string; toPlaceId?: string; quantity: number; reason: string; note: string }

export function Inventory({ items: given, places, record, loadHistory, timeZone, lang, strings, className }: InventoryProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...INVENTORY_DICTIONARY[locale], ...strings }

  const [answers, setAnswers] = React.useState<Record<string, StockState>>({})
  const items = given.map((item) => latest(item, answers[item.id]))
  const find = (id: string) => items.find((item) => item.id === id)

  const [query, setQuery] = React.useState("")
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]>("all")
  const [wantedPlace, setPlace] = React.useState("")
  const placeId = places.some((p) => p.id === wantedPlace) ? wantedPlace : ""
  const shown = filterItems(items, { query, filter, placeId })

  const [openId, setOpen] = React.useState("")
  const [count, setCount] = React.useState<CountSession | null>(null)
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({})
  const [countError, setCountError] = React.useState<{ id: string; text: string }>({ id: "", text: "" })
  const [busy, setBusy] = React.useState<string[]>([])
  const [announce, setAnnounce] = React.useState("")
  const [focusKey, setFocusKey] = React.useState(0)
  const [code, setCode] = React.useState("")
  const [scanError, setScanError] = React.useState("")
  const sending = React.useRef(new Set<string>())
  useKeepFocus(busy.length > 0)
  const attempts = React.useRef(new Map<string, { sig: string; key: string }>())

  const open = find(openId)
  const view = count ? "count" : open ? "item" : "list"
  const heading = React.useRef<HTMLHeadingElement>(null)
  const scanField = React.useRef<HTMLInputElement>(null)
  // Set by a press that changes the view; a scan leaves focus on the scan field.
  const moveFocus = React.useRef(false)
  React.useEffect(() => {
    if (moveFocus.current) heading.current?.focus()
    moveFocus.current = false
  }, [view, openId])

  const say = (text: string) =>
    // A repeat of the same text would not be read again.
    setAnnounce((said) => text + (said.endsWith(" ") ? "" : " "))

  const draftFor = (item: StockItem): Draft => {
    const first = placeId || places[0]?.id || ""
    const draft: Draft = drafts[item.id] ?? {
      type: "received", placeId: first, toPlaceId: "", amount: "", reason: "", note: "", error: "",
    }
    const here = places.some((p) => p.id === draft.placeId) ? draft.placeId : first
    const there = places.some((p) => p.id === draft.toPlaceId)
      ? draft.toPlaceId
      : (places.find((p) => p.id !== here)?.id ?? "")
    return { ...draft, placeId: here, toPlaceId: there }
  }

  /** One change at a time for each item. Null when one is already on its way. */
  async function send(id: string, content: Content, startedFrom: number): Promise<RecordResult | null> {
    if (sending.current.has(id)) return null
    sending.current.add(id)
    setBusy([...sending.current])
    // A count made against another amount is another count.
    const sig = JSON.stringify([content, content.type === "counted" && startedFrom])
    let attempt = attempts.current.get(id)
    if (attempt?.sig !== sig) attempts.current.set(id, (attempt = { sig, key: newKey() }))
    const base = {
      idempotencyKey: attempt.key,
      itemId: id,
      placeId: content.placeId,
      quantity: content.quantity,
      reason: content.reason,
      note: content.note,
    }
    const change: StockChange =
      content.type === "moved"
        ? { ...base, type: "moved", toPlaceId: content.toPlaceId! }
        : content.type === "counted"
          ? { ...base, type: "counted", startedFrom }
          : { ...base, type: content.type }
    let result: RecordResult
    try {
      result = await record(change)
    } catch {
      result = { ok: false }
    }
    sending.current.delete(id)
    setBusy([...sending.current])
    const state = result.item
    if (state) {
      setAnswers((all) => (all[id] && all[id].version > state.version ? all : { ...all, [id]: state }))
    }
    if (result.ok) attempts.current.delete(id)
    return result
  }

  function saved(item: StockItem, state: StockState) {
    say(
      t.saved
        .replace("{name}", item.name)
        .replace("{n}", formatQuantity(amountAt(state.levels, ""), locale))
        .replace("{unit}", item.unit)
    )
  }

  function goTo(item: StockItem) {
    if (count) {
      const index = count.ids.indexOf(item.id)
      if (index < 0) return setScanError(t.notInCount.replace("{name}", item.name))
      setCount((now) => now && { ...now, index })
    } else setOpen(item.id)
    setScanError("")
    say(t.scanned.replace("{name}", item.name))
  }

  async function saveChange() {
    if (!open) return
    const draft = draftFor(open)
    const scanned = scannedItem(items, draft.amount)
    if (scanned) {
      setDrafts((all) => ({ ...all, [open.id]: { ...draft, amount: "", error: "" } }))
      return goTo(scanned)
    }
    const quantity = parseQuantity(draft.amount)
    const reason = draft.reason.trim()
    const error =
      quantity === null
        ? t.badAmount
        : quantity === 0 && draft.type !== "counted"
          ? t.zeroAmount
          : draft.type === "moved" && (!draft.toPlaceId || draft.toPlaceId === draft.placeId)
            ? t.samePlace
            : draft.type === "wasted" && !reason
              ? t.reasonNeeded
              : ""
    const keep = (patch: Partial<Draft>) => setDrafts((all) => ({ ...all, [open.id]: { ...draft, ...patch } }))
    keep({ error })
    if (error || quantity === null) return
    const result = await send(
      open.id,
      {
        type: draft.type,
        placeId: draft.placeId,
        toPlaceId: draft.type === "moved" ? draft.toPlaceId : undefined,
        quantity,
        reason,
        note: draft.note.trim(),
      },
      amountAt(open.levels, draft.placeId)
    )
    if (!result) return
    if (!result.ok) return keep({ error: result.error || t.failed })
    keep({ amount: "", reason: "", note: "", error: "" })
    saved(open, result.item)
  }

  function startCount() {
    const ids = shown.map((item) => item.id)
    setCount({
      placeId,
      ids,
      started: Object.fromEntries(shown.map((item) => [item.id, amountAt(item.levels, placeId)])),
      index: 0,
      typed: {},
      done: {},
    })
    setOpen("")
    setCountError({ id: "", text: "" })
    setFocusKey((n) => n + 1)
  }

  async function saveCount() {
    if (!count) return
    const id = count.ids[count.index]
    const item = find(id)
    if (!item) return
    const scanned = scannedItem(items, count.typed[id] ?? "")
    if (scanned) {
      setCount({ ...count, typed: { ...count.typed, [id]: "" } })
      goTo(scanned)
      return setFocusKey((n) => n + 1)
    }
    const quantity = parseQuantity(count.typed[id] ?? "")
    if (quantity === null) return setCountError({ id, text: t.badAmount })
    const from = count.started[id]
    if (amountAt(item.levels, count.placeId) !== from) return
    setCountError({ id: "", text: "" })
    const result = await send(
      id,
      { type: "counted", placeId: count.placeId, quantity, reason: "", note: "" },
      from
    )
    if (!result) return
    if (!result.ok) return setCountError({ id, text: result.error || t.failed })
    const after = amountAt(result.item.levels, count.placeId)
    setCount(
      (now) => {
        // Another count may have been started meanwhile.
        if (now?.ids !== count.ids) return now
        return {
          ...now,
          // Going back to this item compares with what the server holds now.
          started: { ...now.started, [id]: after },
          done: { ...now.done, [id]: { from, counted: quantity, name: item.name, unit: item.unit } },
          index: now.ids[now.index] === id ? now.index + 1 : now.index,
        }
      }
    )
    saved(item, result.item)
    setFocusKey((n) => n + 1)
  }

  function scan(event: React.FormEvent) {
    event.preventDefault()
    if (!code.trim()) return
    const item = findByCode(items, code)
    const field = scanField.current
    field?.focus()
    // Selected, so the next scan writes over it.
    requestAnimationFrame(() => field?.select())
    if (!item) return setScanError(t.unknownCode.replace("{code}", code.trim()))
    goTo(item)
  }

  const title = view === "item" ? open!.name : t.title
  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="inventory"
      className={cn("w-full bg-background text-start text-foreground", className)}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
        <span role="status" className="sr-only">
          {announce}
        </span>
        {view === "item" && (
          <Button
            type="button"
            variant="ghost"
            className="-ms-2 h-11 self-start"
            onClick={() => {
              moveFocus.current = true
              setOpen("")
            }}
          >
            <ArrowLeft className="rtl:rotate-180" aria-hidden />
            {t.back}
          </Button>
        )}
        <h2 ref={heading} tabIndex={-1} className="m-0 text-2xl font-bold break-words text-foreground outline-none">
          {title}
        </h2>

        <form onSubmit={scan} className="flex gap-2">
          <Input
            ref={scanField}
            name="code"
            aria-label={t.scan}
            aria-describedby={scanError ? "inventory-scan-error" : undefined}
            placeholder={t.scan}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="h-11 text-base"
          />
          <Button type="submit" variant="outline" className="h-11 shrink-0">
            <ScanLine aria-hidden />
            {t.find}
          </Button>
        </form>
        {scanError && (
          <div id="inventory-scan-error" role="alert" className="-mt-2 text-sm break-words text-destructive">
            {scanError}
          </div>
        )}

        {view === "list" && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Input type="search" aria-label={t.search} placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 w-full text-base sm:w-auto sm:flex-1" />
              <select aria-label={t.place} value={placeId} onChange={(e) => setPlace(e.target.value)} className={cn(SELECT, "w-auto flex-1 sm:flex-none")}>
                <option value="">{t.allPlaces}</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <div role="group" aria-label={t.filter} className="flex gap-1">
                {FILTERS.map((key) => (
                  <Button key={key} type="button" variant={filter === key ? "default" : "outline"} aria-pressed={filter === key} className="h-11" onClick={() => setFilter(key)}>
                    {t[key]}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="status" className="text-sm text-muted-foreground">
                {items.length === 0 ? t.empty : shown.length === 0 ? t.none : t.shown.replace("{n}", String(shown.length))}
              </div>
              <Button type="button" variant="outline" data-slot="inventory-start" className="h-11" disabled={!placeId || !shown.length} onClick={startCount}>
                {t.startCount}
              </Button>
              {!placeId && <div className="w-full text-end text-xs text-muted-foreground">{t.choosePlace}</div>}
            </div>
            <ul className="m-0 list-none divide-y rounded-xl border p-0 empty:hidden">
              {shown.map((item) => {
                const status = statusOf(item, placeId)
                return (
                  <li key={item.id} className="m-0">
                    <button
                      type="button"
                      data-item={item.id}
                      onClick={() => {
                        moveFocus.current = true
                        setOpen(item.id)
                      }}
                      className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-start outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
                    >
                      <span className="min-w-0 flex-1 font-medium break-words">{item.name}</span>
                      <span
                        data-status={status}
                        className={cn(
                          "shrink-0 rounded-full border px-2 py-0.5 text-xs",
                          status === "out" && "border-destructive text-destructive",
                          status === "low" && "bg-muted font-semibold",
                          status === "ok" && "sr-only"
                        )}
                      >
                        {t[status]}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {formatQuantity(amountAt(item.levels, placeId), locale)} {item.unit}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {view === "item" && (
          <ItemView
            item={open!}
            places={places}
            draft={draftFor(open!)}
            busy={busy.includes(open!.id)}
            loadHistory={loadHistory}
            timeZone={timeZone}
            lang={locale}
            t={t}
            onDraft={(patch) =>
              setDrafts((all) => ({ ...all, [open!.id]: { ...draftFor(open!), error: "", ...patch } }))
            }
            onSave={saveChange}
          />
        )}

        {count && (
          <Count
            session={count}
            item={find(count.ids[count.index])}
            placeName={places.find((p) => p.id === count.placeId)?.name}
            busy={busy.includes(count.ids[count.index])}
            error={countError.id === count.ids[count.index] ? countError.text : ""}
            focusKey={focusKey}
            lang={locale}
            t={t}
            onTyped={(value) => {
              setCountError({ id: "", text: "" })
              setCount({ ...count, typed: { ...count.typed, [count.ids[count.index]]: value } })
            }}
            onAccept={(now) => {
              setCountError({ id: "", text: "" })
              setCount({ ...count, started: { ...count.started, [count.ids[count.index]]: now } })
              setFocusKey((n) => n + 1)
            }}
            onSave={saveCount}
            onStep={(index) => {
              setCount({ ...count, index })
              setFocusKey((n) => n + 1)
            }}
            onEnd={() => {
              moveFocus.current = true
              setCount(null)
            }}
          />
        )}
      </div>
    </div>
  )
}
