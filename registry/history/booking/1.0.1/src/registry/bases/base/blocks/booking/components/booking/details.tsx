"use client"

import * as React from "react"
import { CircleAlert, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { BookingStrings } from "./dictionary"
import type { BookingDetails, DetailErrors } from "./use-booking"

type DetailsProps = {
  t: BookingStrings
  details: BookingDetails
  errors: DetailErrors
  onEdit: (key: keyof BookingDetails, value: string) => void
  onBack: () => void
  onNext: () => boolean
}

export function Details({ t, details, errors, onEdit, onBack, onNext }: DetailsProps) {
  const id = React.useId()
  const field = (key: keyof BookingDetails, label: string, hint?: string) => {
    const error = errors[key]
    const shared = {
      id: `${id}-${key}`,
      name: key,
      value: details[key],
      "aria-invalid": !!error,
      "aria-describedby": error ? `${id}-${key}-error` : hint ? `${id}-hint` : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onEdit(key, event.target.value),
    }
    return (
      <div>
        <label htmlFor={shared.id} className="mb-1.5 block text-sm font-medium">
          {label}
        </label>
        {key === "note" ? (
          <Textarea {...shared} maxLength={500} className="text-base" />
        ) : (
          <Input
            {...shared}
            type={key === "name" ? "text" : key === "email" ? "email" : "tel"}
            autoComplete={key === "phone" ? "tel" : key}
            maxLength={key === "email" ? 254 : 60}
            dir={key === "name" ? undefined : "ltr"}
            className={cn("h-11 text-base", key !== "name" && "rtl:text-right")}
          />
        )}
        {error && (
          <div id={`${shared.id}-error`} role="alert" className="mt-1 text-sm text-destructive">
            {t[error]}
          </div>
        )}
      </div>
    )
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        if (!onNext()) {
          requestAnimationFrame(() =>
            form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()
          )
        }
      }}
    >
      {field("name", t.name)}
      <div id={`${id}-hint`} className="text-sm text-muted-foreground">
        {t.contactHint}
      </div>
      {field("email", t.email, t.contactHint)}
      {field("phone", t.phone, t.contactHint)}
      {field("note", `${t.note} (${t.optional})`)}
      <div className="flex justify-between gap-2 border-t pt-4">
        <Button type="button" variant="outline" className="h-11 px-5" onClick={onBack}>
          {t.back}
        </Button>
        <Button type="submit" className="h-11 px-5">
          {t.continue}
        </Button>
      </div>
    </form>
  )
}

type ReviewProps = {
  t: BookingStrings
  rows: [label: string, value: string][]
  busy: boolean
  /** Set after a failed attempt; an empty string means no message from the server. */
  failure: string | null
  onBack: () => void
  onConfirm: () => void
}

export function Review({ t, rows, busy, failure, onBack, onConfirm }: ReviewProps) {
  const alert = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (failure !== null) alert.current?.focus()
  }, [failure])

  return (
    <div className="flex flex-col gap-4" aria-busy={busy}>
      <dl className="m-0 divide-y rounded-xl border bg-card px-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-3">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="m-0 min-w-0 text-end font-medium break-words">
              {/* A phone number keeps its order, whichever digits it was typed in. */}
              <bdi dir={label === t.phone ? "ltr" : undefined}>{value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <div className="text-sm text-muted-foreground">{t.noPayment}</div>
      {failure !== null && (
        <div
          ref={alert}
          role="alert"
          tabIndex={-1}
          className="flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive outline-none"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {failure || t.failed}
        </div>
      )}
      <div className="flex justify-between gap-2 border-t pt-4">
        <Button type="button" variant="outline" className="h-11 px-5" disabled={busy} onClick={onBack}>
          {t.back}
        </Button>
        <Button type="button" className="h-11 px-5" disabled={busy} onClick={onConfirm}>
          {busy && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
          {busy ? t.confirming : t.confirm}
        </Button>
      </div>
      <span role="status" className="sr-only">
        {busy ? t.confirming : ""}
      </span>
    </div>
  )
}
