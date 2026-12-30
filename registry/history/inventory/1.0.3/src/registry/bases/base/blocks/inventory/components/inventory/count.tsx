"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { InventoryLang, InventoryStrings } from "./dictionary"
import { Field } from "./item-view"
import { formatQuantity } from "./quantity"
import { amountAt, type StockItem } from "./stock"

export type CountSession = {
  placeId: string
  ids: string[]
  /** The amount each count is compared with: what it was when the count started. */
  started: Record<string, number>
  index: number
  typed: Record<string, string>
  done: Record<string, { from: number; counted: number; name: string; unit: string }>
}

type Props = {
  session: CountSession
  /** The current item, unless the app has withdrawn it. */
  item?: StockItem
  placeName?: string
  busy: boolean
  error: string
  /** Changes when the count input should take focus. */
  focusKey: number
  lang: InventoryLang
  t: InventoryStrings
  onTyped: (value: string) => void
  onAccept: (now: number) => void
  onSave: () => void
  onStep: (index: number) => void
  onEnd: () => void
}

export function Count({ session, item, placeName, busy, error, t, lang, ...props }: Props) {
  const { index, ids, placeId } = session
  const finished = index >= ids.length
  const input = React.useRef<HTMLInputElement>(null)
  // Takes the focus where there is nothing to type.
  const notice = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    ;(input.current ?? notice.current)?.focus()
  }, [props.focusKey])

  const end = (
    <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={props.onEnd}>
      {finished ? t.back : t.stop}
    </Button>
  )
  if (placeName === undefined) {
    return (
      <div className="flex flex-col items-start gap-3">
        <div role="alert">{t.placeGone}</div>
        {end}
      </div>
    )
  }

  if (finished) {
    const done = Object.values(session.done)
    const off = done.filter((row) => row.counted !== row.from)
    return (
      <div data-slot="inventory-summary" className="mx-auto flex w-full max-w-lg flex-col gap-3">
        <div ref={notice} tabIndex={-1} className="text-lg font-semibold outline-none">
          {t.summary}
        </div>
        <div>{t.countedNumber.replace("{n}", String(done.length))}</div>
        <div>{t.skippedNumber.replace("{n}", String(ids.length - done.length))}</div>
        {off.length === 0 ? (
          <div>{t.noDifferences}</div>
        ) : (
          <div>
            <div className="mb-1 font-semibold">{t.differences}</div>
            <ul className="m-0 list-none divide-y p-0">
              {off.map((row) => (
                <li key={row.name} className="m-0 flex justify-between gap-3 py-2">
                  <span className="min-w-0 break-words">{row.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {formatQuantity(row.from, lang)} {lang === "ar" ? "←" : "→"} {formatQuantity(row.counted, lang)} {row.unit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {end}
      </div>
    )
  }

  const id = ids[index]
  const started = session.started[id]
  const now = item ? amountAt(item.levels, placeId) : started
  const changed = now !== started
  return (
    <form
      noValidate
      data-slot="inventory-count"
      aria-busy={busy}
      className="mx-auto flex w-full max-w-lg flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!changed) props.onSave()
      }}
    >
      <div className="flex justify-between gap-3 text-sm text-muted-foreground">
        <span>{t.countTitle.replace("{place}", placeName)}</span>
        <span>{t.step.replace("{n}", String(index + 1)).replace("{total}", String(ids.length))}</span>
      </div>
      {!item ? (
        <div ref={notice} tabIndex={-1} role="alert" className="outline-none">
          {t.gone}
        </div>
      ) : (
        <>
          <div className="text-xl font-bold break-words">{item.name}</div>
          <dl className="m-0 rounded-lg border px-3 py-2">
            <div className="flex justify-between gap-3">
              <dt>{t.started}</dt>
              <dd data-slot="inventory-started" className="m-0 font-semibold tabular-nums">
                {formatQuantity(changed ? started : now, lang)} {item.unit}
              </dd>
            </div>
            {changed && (
              <div className="flex justify-between gap-3">
                <dt>{t.now}</dt>
                <dd data-slot="inventory-now" className="m-0 font-semibold tabular-nums">
                  {formatQuantity(now, lang)} {item.unit}
                </dd>
              </div>
            )}
          </dl>
          {changed && (
            <div role="alert" className="flex flex-col items-start gap-2 rounded-lg border border-destructive p-3">
              <span>{t.changed}</span>
              <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={() => props.onAccept(now)}>
                {t.accept}
              </Button>
            </div>
          )}
          <Field label={t.found.replace("{unit}", item.unit)}>
            <Input
              ref={input}
              name="count"
              inputMode="decimal"
              autoComplete="off"
              readOnly={busy}
              value={session.typed[id] ?? ""}
              onChange={(e) => props.onTyped(e.target.value)}
              className="h-14 text-center text-2xl"
            />
          </Field>
          {error && (
            <div role="alert" className="text-sm break-words text-destructive">
              {error}
            </div>
          )}
          <Button type="submit" className="h-12" disabled={busy || changed}>
            {busy ? t.saving : t.saveNext}
          </Button>
        </>
      )}
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" className="h-11" disabled={busy || index === 0} onClick={() => props.onStep(index - 1)}>
          {t.previous}
        </Button>
        <Button type="button" variant="ghost" className="h-11" disabled={busy} onClick={() => props.onStep(index + 1)}>
          {t.skip}
        </Button>
        {end}
      </div>
    </form>
  )
}
