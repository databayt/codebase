"use client"

import * as React from "react"
import { Paperclip } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import { formatInstant, formatNumber, isPast } from "./logic"
import { createWork, type WorkOptions } from "./work"
import { FileName, type Shared } from "./parts"

export function Student({ lang, t, ...props }: WorkOptions & Shared) {
  const { task, timeZone } = props
  const [work] = React.useState(() => createWork(props))
  const state = React.useSyncExternalStore(work.subscribe, work.snapshot, work.initial)
  React.useLayoutEffect(() => {
    work.use({ ...props })
  })
  const sig = JSON.stringify(props.submission ?? null)
  React.useLayoutEffect(() => {
    work.adopt(props.submission ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, work])

  React.useEffect(() => {
    work.enter()
    const hidden = () => document.visibilityState === "hidden" && work.flush()
    const leave = (event: BeforeUnloadEvent) => {
      const now = work.snapshot()
      if (now.uploads.length || now.sending || now.unstored || now.save === "failed") event.preventDefault()
    }
    document.addEventListener("visibilitychange", hidden)
    window.addEventListener("pagehide", work.flush)
    window.addEventListener("online", work.flush)
    window.addEventListener("beforeunload", leave)
    return () => {
      document.removeEventListener("visibilitychange", hidden)
      window.removeEventListener("pagehide", work.flush)
      window.removeEventListener("online", work.flush)
      window.removeEventListener("beforeunload", leave)
      work.leave()
    }
  }, [work])

  const [asking, setAsking] = React.useState(false)
  const [focus, setFocus] = React.useState<{ on: string } | null>(null)
  const box = React.useRef<HTMLDivElement>(null)
  const picker = React.useRef<HTMLInputElement>(null)
  const id = React.useId()
  React.useEffect(() => {
    // A late answer must not pull anybody out of another part of the page.
    const active = document.activeElement
    if (active && active !== document.body && !box.current?.contains(active)) return
    if (focus) box.current?.querySelector<HTMLElement>(`[data-focus="${focus.on}"]`)?.focus()
  }, [focus])

  const { server } = state
  const due = isPast(props.now, task.dueAt)
  const closed = due && !task.allowLate
  const returned = server?.returned
  const handedIn = !!server?.submittedAt
  const editing = !handedIn || state.editing
  const when = (instant: string) => formatInstant(instant, lang, timeZone)
  const number = (value: number) => formatNumber(value, lang)
  const saveText = { idle: state.dirty ? t.unsaved : "", saving: t.saving, saved: t.saved, failed: state.error ?? t.saveFailed }[state.save]
  const problem = state.problem && { uploads: t.waitUploads, nothing: t.nothing, closed: t.closed, failed: state.error ?? t.submitFailed }[state.problem]

  async function send() {
    const done = await work.submit()
    setAsking(false)
    setFocus({ on: done ? "result" : "submit" })
  }

  return (
    <div ref={box} className="flex flex-col gap-3">
      {returned && (
        <div data-slot="assignments-returned" className="flex flex-col gap-1 rounded-lg border bg-muted p-3 text-sm">
          <strong className="text-base">
            {t.mark.replace("{score}", number(returned.score)).replace("{max}", number(task.maxScore))}
          </strong>
          {task.rubric?.map((criterion) => (
            <div key={criterion.id} className="flex justify-between gap-2">
              <bdi>{criterion.label}</bdi>
              <span>{`${number(returned.rubric?.[criterion.id] ?? 0)} / ${number(criterion.max)}`}</span>
            </div>
          ))}
          {returned.comment && <div dir="auto" className="whitespace-pre-wrap">{returned.comment}</div>}
        </div>
      )}
      {handedIn && (
        <div role="status" tabIndex={-1} data-focus="result" data-slot="assignments-handed" className="rounded-lg border p-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {t.handedIn.replace("{when}", when(server.submittedAt!))}
          {server.late && <strong className="ms-2 text-destructive">{t.late}</strong>}
        </div>
      )}

      {state.conflict && (
        <div role="alert" data-slot="assignments-conflict" className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3 text-sm">
          <span>{t.conflict}</span>
          <div dir="auto" className="max-h-32 overflow-auto rounded bg-muted p-2 whitespace-pre-wrap">{state.conflict.text}</div>
          {state.conflict.files.map((file) => (
            <FileName key={file.id} file={file} lang={lang} />
          ))}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => { setFocus({ on: "text" }); work.keepMine() }}>{t.keepMine}</Button>
            <Button type="button" variant="outline" onClick={() => { setFocus({ on: "text" }); work.useTheirs() }}>{t.useTheirs}</Button>
          </div>
        </div>
      )}

      {!editing ? (
        <>
          {server.text && <div dir="auto" className="rounded-lg border p-3 text-sm whitespace-pre-wrap">{server.text}</div>}
          {server.files.map((file) => (
            <FileName key={file.id} file={file} lang={lang} />
          ))}
          {task.allowResubmit && !closed && (
            <Button type="button" variant="outline" className="h-11 self-start" onClick={() => { setFocus({ on: "text" }); work.again() }}>
              {t.again}
            </Button>
          )}
        </>
      ) : closed && !state.dirty ? (
        <div role="status" className="text-sm">{t.closed}</div>
      ) : (
        <>
          <div className="grid gap-1">
            <label htmlFor={`${id}-text`} className="text-sm font-medium">{t.yourWork}</label>
            <Textarea
              id={`${id}-text`}
              data-focus="text"
              dir="auto"
              rows={6}
              maxLength={20000}
              readOnly={state.sending}
              value={state.text}
              onChange={(e) => work.type(e.target.value)}
              onBlur={() => state.save !== "failed" && work.flush()}
            />
          </div>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {state.files.map((file) => (
              <li key={file.id} data-file={file.name} className="m-0 flex items-center gap-2 rounded-lg border p-2">
                <FileName file={file} lang={lang} />
                <Button
                  type="button"
                  variant="ghost"
                  className="ms-auto"
                  aria-label={t.removeName.replace("{name}", file.name)}
                  onClick={() => {
                    if (state.sending) return
                    picker.current?.parentElement?.querySelector("button")?.focus()
                    work.removeFile(file.id)
                  }}
                >
                  {t.remove}
                </Button>
              </li>
            ))}
            {state.uploads.map((upload) => (
              <li key={upload.key} data-file={upload.file.name} className="m-0 flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm">
                <bdi className="min-w-0 truncate">{upload.file.name}</bdi>
                {upload.failed ? (
                  <span role="alert" className="text-destructive">{upload.error ?? t.uploadFailed}</span>
                ) : (
                  <progress aria-label={t.uploading.replace("{name}", upload.file.name)} value={upload.progress} max={1} className="h-2 w-28 appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" />
                )}
                <span className="ms-auto flex gap-1">
                  {upload.failed && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        // This button goes away, so the focus moves first.
                        picker.current?.parentElement?.querySelector("button")?.focus()
                        work.retryUpload(upload.key)
                      }}
                    >
                      {t.retry}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={t.removeName.replace("{name}", upload.file.name)}
                    onClick={() => {
                      picker.current?.parentElement?.querySelector("button")?.focus()
                      work.cancelUpload(upload.key)
                    }}
                  >
                    {t.remove}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
          <div>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              accept={task.fileTypes?.map((type) => `.${type}`).join(",")}
              onChange={(e) => {
                work.add(Array.from(e.target.files ?? []))
                e.target.value = ""
              }}
            />
            <Button type="button" variant="outline" className="h-11" onClick={() => !state.sending && picker.current?.click()}>
              <Paperclip /> {t.attach}
            </Button>
            <div className="mt-1 text-xs text-muted-foreground">
              {t.limits
                .replace("{count}", number(task.maxFiles ?? 5))
                .replace("{size}", number((task.maxBytes ?? 10_000_000) / 1_000_000))
                .replace("{types}", task.fileTypes?.join(", ") || t.anyType)}
            </div>
            {state.refused.map((item, i) => (
              <div key={i} role="alert" className="text-sm text-destructive">
                <bdi>{item.name}</bdi>: {t[item.why]}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <div role="status" data-slot="assignments-save" data-state={state.save} className="min-w-0 flex-1 basis-32 text-sm text-muted-foreground">
              {saveText}
            </div>
            <Button type="button" variant="outline" className="h-11" onClick={() => !state.sending && work.saveNow()}>
              {t.saveDraft}
            </Button>
            {!asking && (
              <Button type="button" data-focus="submit" className="h-11" onClick={() => work.check() && (setAsking(true), setFocus({ on: "confirm" }))}>
                {handedIn ? t.submitAgain : t.submit}
              </Button>
            )}
          </div>
          {problem && <div role="alert" className="text-sm text-destructive">{problem}</div>}
          {asking && (
            <div role="group" aria-labelledby={`${id}-ask`} className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
              <span id={`${id}-ask`} className="flex-1 basis-48 text-sm">
                {due ? t.askLate : task.allowResubmit ? t.ask : t.askOnce}
              </span>
              <Button type="button" variant="outline" onClick={() => { if (state.sending) return; setAsking(false); setFocus({ on: "submit" }) }}>
                {t.keepWorking}
              </Button>
              <Button type="button" data-focus="confirm" aria-disabled={state.sending} onClick={() => void send()}>
                {state.sending ? t.sending : t.confirm}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
