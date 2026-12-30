"use client"

import * as React from "react"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { StayStrings } from "./dictionary"
import { addDays, nightsBetween, todayIn } from "./query"
import type { StayQuery } from "./types"

const never = () => () => {}

type Props = {
  query: StayQuery
  t: StayStrings
  timeZone?: string
  maxGuests: number
  onSearch: (patch: Partial<StayQuery>) => void
}

export function SearchBar({ query, t, timeZone, maxGuests, onSearch }: Props) {
  // Null on the server and during hydration: the clock is only read in the browser.
  const today = React.useSyncExternalStore(
    never,
    () => todayIn(timeZone ?? new Intl.DateTimeFormat().resolvedOptions().timeZone),
    () => null
  )
  const id = React.useId()
  const applied = JSON.stringify([query.where, query.checkIn, query.checkOut, query.guests])
  const fresh = () => ({
    applied,
    where: query.where,
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    guests: query.guests,
    error: "",
  })
  const [draft, setDraft] = React.useState(fresh)
  // A filter or sort change leaves what is being typed here alone.
  if (draft.applied !== applied) setDraft(fresh())
  const edit = (patch: Partial<typeof draft>) => setDraft({ ...draft, ...patch, error: "" })

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const { where, checkIn, checkOut, guests } = draft
    let error = ""
    if (!checkIn !== !checkOut) error = t.needBoth
    else if (checkIn && !nightsBetween(checkIn, checkOut)) error = t.badOrder
    else if (checkIn && today && checkIn < today) error = t.past
    if (error) return setDraft({ ...draft, error })
    onSearch({ where, checkIn, checkOut, guests })
  }

  const field = "flex min-w-0 flex-col gap-1 text-xs font-medium"
  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={t.searchLabel}
      className="rounded-xl border bg-card p-3"
    >
      <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[2fr_1fr_1fr_6rem_auto]">
        <label className={`${field} col-span-2 lg:col-span-1`}>
          {t.where}
          <Input
            name="where"
            type="search"
            maxLength={120}
            className="h-11"
            placeholder={t.wherePlaceholder}
            value={draft.where}
            onChange={(e) => edit({ where: e.target.value })}
          />
        </label>
        {(["checkIn", "checkOut"] as const).map((name) => (
          <label key={name} className={field}>
            {t[name]}
            <Input
              name={name}
              type="date"
              className="h-11"
              min={
                name === "checkOut" && draft.checkIn
                  ? addDays(draft.checkIn, 1)
                  : (today ?? undefined)
              }
              value={draft[name]}
              aria-invalid={!!draft.error}
              aria-describedby={draft.error ? id : undefined}
              onChange={(e) => edit({ [name]: e.target.value })}
            />
          </label>
        ))}
        <label className={field}>
          {t.guests}
          <select
            name="guests"
            value={draft.guests}
            onChange={(e) => edit({ guests: Number(e.target.value) })}
            className="h-11 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {Array.from({ length: Math.max(maxGuests, draft.guests) }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" className="h-11 px-5">
          <Search aria-hidden />
          {t.search}
        </Button>
      </div>
      {draft.error && (
        <div id={id} role="alert" className="mt-2 text-sm text-destructive">
          {draft.error}
        </div>
      )}
    </form>
  )
}
