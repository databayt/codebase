"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import {
  moveStart,
  readForm,
  type CalendarEvent,
  type EventForm,
  type FormProblem,
} from "./dates"
import type { EventCalendarStrings } from "./dictionary"
import type { UseEventCalendarOptions } from "./use-event-calendar"
import { useKeepFocus } from "./use-keep-focus"

type Props = Pick<UseEventCalendarOptions, "createEvent" | "updateEvent" | "deleteEvent" | "timeZone"> & {
  t: EventCalendarStrings
  dir: "ltr" | "rtl"
  /** The event being opened; absent for a new one. */
  event?: CalendarEvent
  initial: EventForm
  onSaved: (event: CalendarEvent | undefined) => void
  onDeleted: (id: string) => void
  onClose: () => void
}

/** Create, read, edit and delete one event. A failed call keeps what was typed. */
export function EventDialog({ t, dir, event, initial, timeZone, ...props }: Props) {
  const [form, setForm] = React.useState(initial)
  const [busy, setBusy] = React.useState<"save" | "delete" | null>(null)
  useKeepFocus(busy !== null)
  const [ask, setAsk] = React.useState<"delete" | "discard" | null>(null)
  const [problem, setProblem] = React.useState<FormProblem | null>(null)
  const [failure, setFailure] = React.useState<string | null>(null)
  const sending = React.useRef(false)
  const id = React.useId()

  const save = event ? props.updateEvent : props.createEvent
  const editable = !event?.readOnly && Boolean(save)
  const removable = Boolean(event && !event.readOnly && props.deleteEvent)
  const dirty = editable && JSON.stringify(form) !== JSON.stringify(initial)

  function set(change: Partial<EventForm>) {
    setForm((old) => ({ ...old, ...change }))
    setProblem(null)
  }

  function close() {
    if (sending.current) return
    if (dirty && ask !== "discard") setAsk("discard")
    else props.onClose()
  }

  /** One call at a time: a second click while sending does nothing. */
  async function send(
    kind: "save" | "delete",
    call: () => Promise<{ ok: boolean; error?: string; event?: CalendarEvent }>,
    done: (event?: CalendarEvent) => void
  ) {
    if (sending.current) return
    sending.current = true
    setBusy(kind)
    setFailure(null)
    let result: Awaited<ReturnType<typeof call>>
    try {
      result = await call()
    } catch {
      result = { ok: false }
    }
    sending.current = false
    setBusy(null)
    if (result.ok) done(result.event)
    else setFailure(result.error ?? (kind === "save" ? t.saveFailed : t.removeFailed))
  }

  function submit(submitted: React.FormEvent) {
    submitted.preventDefault()
    if (!editable) return
    const read = readForm(form, timeZone, event)
    if ("problem" in read) return setProblem(read.problem)
    void send(
      "save",
      () => (event ? props.updateEvent!(event.id, read.input) : props.createEvent!(read.input)),
      props.onSaved
    )
  }

  const locked = !editable || busy !== null
  const message = problem && { title: t.needTitle, date: t.needDate, order: t.badOrder }[problem]
  const field = (name: string, label: string, control: React.ReactNode) => (
    <div className="grid min-w-0 gap-1">
      <label htmlFor={`${id}-${name}`} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {control}
    </div>
  )
  const when = (side: "start" | "end") => {
    const day = side === "start" ? "startDay" : "endDay"
    const time = side === "start" ? "startTime" : "endTime"
    const change = (next: Partial<EventForm>) => {
      if (side === "end") return set(next)
      set(moveStart(form, next.startDay ?? form.startDay, next.startTime ?? form.startTime))
    }
    return (
      <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-2">
        {field(
          day,
          side === "start" ? t.starts : t.ends,
          <Input
            id={`${id}-${day}`}
            type="date"
            value={form[day]}
            disabled={locked}
            aria-invalid={problem === "date" || (side === "end" && problem === "order")}
            onChange={(e) => change({ [day]: e.target.value })}
          />
        )}
        {!form.allDay &&
          field(
            time,
            side === "start" ? t.startTime : t.endTime,
            <Input
              id={`${id}-${time}`}
              type="time"
              value={form[time]}
              disabled={locked}
              aria-invalid={problem === "date" || (side === "end" && problem === "order")}
              onChange={(e) => change({ [time]: e.target.value })}
            />
          )}
      </div>
    )
  }

  return (
    <Dialog open onOpenChange={(open: boolean) => !open && close()}>
      <DialogContent
        dir={dir}
        showCloseButton={false}
        className="flex max-h-[90dvh] flex-col gap-4 overflow-y-auto text-start"
      >
        <DialogTitle className="m-0 text-base leading-snug font-semibold">{!event ? t.newEvent : editable ? t.editEvent : t.viewEvent}</DialogTitle>
        <DialogDescription className="-mt-2 mb-0 text-xs">
          {t.zone.replace("{zone}", timeZone)}
        </DialogDescription>
        <form noValidate onSubmit={submit} className="flex flex-col gap-3">
          {field(
            "title",
            t.title,
            <Input
              id={`${id}-title`}
              autoFocus
              dir="auto"
              maxLength={200}
              value={form.title}
              readOnly={!editable}
              disabled={busy !== null}
              aria-invalid={problem === "title"}
              onChange={(e) => set({ title: e.target.value })}
            />
          )}
          <label className="flex min-h-8 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={form.allDay}
              disabled={locked}
              onChange={(e) => set({ allDay: e.target.checked })}
            />
            {t.allDay}
          </label>
          {when("start")}
          {when("end")}
          {field(
            "notes",
            t.notes,
            <Textarea
              id={`${id}-notes`}
              dir="auto"
              rows={3}
              maxLength={4000}
              value={form.notes}
              readOnly={!editable}
              disabled={busy !== null}
              onChange={(e) => set({ notes: e.target.value })}
            />
          )}
          {(message || failure) && (
            <div role="alert" className="text-sm text-destructive">
              {message ?? failure}
            </div>
          )}
          {ask ? (
            <div key="ask" role="group" aria-labelledby={`${id}-ask`} className="grid gap-2 border-t pt-3">
              <div id={`${id}-ask`} role="status" className="text-sm">
                {ask === "delete" ? t.removeAsk : t.discardAsk}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {/* The safe answer takes focus. */}
                <Button
                  type="button"
                  variant="outline"
                  autoFocus
                  disabled={busy !== null}
                  onClick={() => setAsk(null)}
                >
                  {t.keep}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy !== null}
                  onClick={() => {
                    if (ask === "discard") return props.onClose()
                    void send(
                      "delete",
                      () => props.deleteEvent!(event!.id),
                      () => props.onDeleted(event!.id)
                    )
                  }}
                >
                  {ask === "discard" ? t.discard : busy ? t.removing : t.removeYes}
                </Button>
              </div>
            </div>
          ) : (
            <div key="actions" className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
              {removable && (
                <Button
                  type="button"
                  variant="ghost"
                  className="me-auto text-destructive"
                  disabled={busy !== null}
                  onClick={() => setAsk("delete")}
                >
                  {t.remove}
                </Button>
              )}
              <Button type="button" variant="outline" disabled={busy !== null} onClick={close}>
                {editable ? t.cancel : t.close}
              </Button>
              {editable && (
                <Button type="submit" disabled={busy !== null}>
                  {busy === "save" ? t.saving : t.save}
                </Button>
              )}
            </div>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
