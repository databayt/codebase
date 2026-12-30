"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { InventoryLang, InventoryStrings } from "./dictionary"
import { formatMoment, formatQuantity } from "./quantity"
import {
  CHANGE_TYPES,
  type ChangeType,
  type HistoryResult,
  type StockEntry,
  type StockItem,
  type StockPlace,
} from "./stock"

export const SELECT =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

export type Draft = {
  type: ChangeType
  placeId: string
  toPlaceId: string
  amount: string
  reason: string
  note: string
  error: string
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}

type Props = {
  item: StockItem
  places: StockPlace[]
  draft: Draft
  busy: boolean
  loadHistory: (itemId: string) => Promise<HistoryResult>
  timeZone: string
  lang: InventoryLang
  t: InventoryStrings
  onDraft: (patch: Partial<Draft>) => void
  onSave: () => void
}

export function ItemView({ item, places, draft, busy, t, lang, onDraft, onSave, ...props }: Props) {
  const amount = (value: number) => formatQuantity(value, lang)
  const place = (id: string) => places.find((p) => p.id === id)?.name ?? id
  const select = (label: string, key: "placeId" | "toPlaceId") => (
    <Field label={label}>
      <select className={SELECT} value={draft[key]} onChange={(e) => onDraft({ [key]: e.target.value })}>
        {places.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </Field>
  )

  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        {item.lowAt > 0 && (
          <div className="text-sm text-muted-foreground">
            {t.lowAt.replace("{n}", amount(item.lowAt)).replace("{unit}", item.unit)}
          </div>
        )}
        <div>
          <div className="mb-1 font-semibold">{t.byPlace}</div>
          <dl data-slot="inventory-levels" className="m-0 divide-y rounded-lg border">
            {places
              .filter((p) => p.id in item.levels)
              .map((p) => (
                <div key={p.id} className="flex justify-between gap-3 px-3 py-2">
                  <dt>{p.name}</dt>
                  <dd className="m-0 font-medium tabular-nums">
                    {amount(item.levels[p.id])} {item.unit}
                  </dd>
                </div>
              ))}
          </dl>
        </div>

        <form
          noValidate
          aria-busy={busy}
          onSubmit={(event) => {
            event.preventDefault()
            onSave()
          }}
        >
          <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
            <legend className="px-1 font-semibold">{t.record}</legend>
            <Field label={t.what}>
              <select
                name="type"
                className={SELECT}
                value={draft.type}
                onChange={(e) => onDraft({ type: e.target.value as ChangeType })}
              >
                {CHANGE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t[type]}
                  </option>
                ))}
              </select>
            </Field>
            {select(draft.type === "moved" ? t.from : t.place, "placeId")}
            {draft.type === "moved" && select(t.to, "toPlaceId")}
            <Field label={(draft.type === "counted" ? t.found : t.amount).replace("{unit}", item.unit)}>
              <Input
                name="amount"
                inputMode="decimal"
                autoComplete="off"
                value={draft.amount}
                onChange={(e) => onDraft({ amount: e.target.value })}
                className="h-11 text-base"
              />
            </Field>
            <Field label={t.reason}>
              <Input name="reason" maxLength={120} value={draft.reason} onChange={(e) => onDraft({ reason: e.target.value })} className="h-11 text-base" />
            </Field>
            <Field label={t.note}>
              <Input name="note" maxLength={300} value={draft.note} onChange={(e) => onDraft({ note: e.target.value })} className="h-11 text-base" />
            </Field>
            {draft.error && (
              <div role="alert" className="text-sm break-words text-destructive">
                {draft.error}
              </div>
            )}
            <Button type="submit" className="h-11">
              {busy ? t.saving : t.save}
            </Button>
          </fieldset>
        </form>
      </div>

      <History key={item.id} item={item} place={place} t={t} lang={lang} {...props} />
    </div>
  )
}

function History({
  item,
  place,
  loadHistory,
  timeZone,
  lang,
  t,
}: Pick<Props, "item" | "loadHistory" | "timeZone" | "lang" | "t"> & { place: (id: string) => string }) {
  const [tries, setTries] = React.useState(0)
  const wanted = `${item.version}:${tries}`
  const [state, setState] = React.useState<{ of: string; entries?: StockEntry[] }>({ of: "" })
  const load = React.useRef(loadHistory)
  React.useEffect(() => {
    load.current = loadHistory
  })
  React.useEffect(() => {
    let live = true
    load.current(item.id).then(
      (result) => live && setState({ of: wanted, entries: result.ok ? result.entries : undefined }),
      () => live && setState({ of: wanted })
    )
    return () => {
      live = false
    }
  }, [item.id, wanted])

  const loading = state.of !== wanted
  return (
    <div data-slot="inventory-history" className="min-w-0" aria-busy={loading}>
      <div className="mb-1 font-semibold">{t.history}</div>
      {loading && !state.entries && <div className="text-sm text-muted-foreground">{t.loading}</div>}
      {!loading && !state.entries && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span role="alert">{t.historyFailed}</span>
          <Button type="button" variant="outline" className="h-11" onClick={() => setTries((n) => n + 1)}>
            {t.retry}
          </Button>
        </div>
      )}
      {state.entries?.length === 0 && <div className="text-sm text-muted-foreground">{t.noHistory}</div>}
      <ul className="m-0 list-none divide-y p-0">
        {state.entries?.map((entry) => (
          <li key={entry.id} className="m-0 py-2 text-sm">
            <div className="flex justify-between gap-3 font-medium">
              <span>{t[entry.type]}</span>
              <span className="tabular-nums">
                {formatQuantity(entry.quantity, lang)} {item.unit}
              </span>
            </div>
            <div className="break-words text-muted-foreground">
              <bdi>{place(entry.placeId)}</bdi>
              {entry.toPlaceId && (
                <>
                  {lang === "ar" ? " ← " : " → "}
                  <bdi>{place(entry.toPlaceId)}</bdi>
                </>
              )}
              {" · "}
              <bdi>{entry.by}</bdi>
              {" · "}
              <bdi>
                <time dateTime={entry.at}>{formatMoment(entry.at, timeZone, lang)}</time>
              </bdi>
            </div>
            {(entry.reason || entry.note) && (
              <div className="break-words">{[entry.reason, entry.note].filter(Boolean).join(" · ")}</div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
