"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import type { SettingsStrings } from "./dictionary"
import type { DangerAction } from "./types"

export function DangerZone({ t, actions }: { t: SettingsStrings; actions: DangerAction[] }) {
  return (
    <div className="flex flex-col gap-3">
      {actions.map((action) => (
        <DangerRow key={action.id} t={t} action={action} />
      ))}
    </div>
  )
}

function DangerRow({ t, action }: { t: SettingsStrings; action: DangerAction }) {
  const [open, setOpen] = React.useState(false)
  const [typed, setTyped] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [failure, setFailure] = React.useState("")
  const [done, setDone] = React.useState(false)
  const running = React.useRef(false)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const matches = typed.trim() === action.phrase.trim()

  function close() {
    setOpen(false)
    setTyped("")
    setFailure("")
    requestAnimationFrame(() => trigger.current?.focus())
  }

  async function run(event: React.FormEvent) {
    event.preventDefault()
    if (running.current || !matches || action.disabled) return
    running.current = true
    setBusy(true)
    setFailure("")
    let result: Awaited<ReturnType<DangerAction["run"]>>
    try {
      result = await action.run()
    } catch {
      result = { ok: false }
    }
    running.current = false
    setBusy(false)
    if (!result.ok) return setFailure(result.error ?? t.actionFailed)
    close()
    setDone(true)
  }

  return (
    <div data-danger={action.id} className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
      <div className="text-sm font-medium">{action.label}</div>
      <div className="text-sm text-muted-foreground">{action.disabled ?? action.description}</div>
      {!open || action.disabled ? (
        <Button
          ref={trigger}
          type="button"
          variant="destructive"
          className="self-start"
          disabled={!!action.disabled}
          onClick={() => {
            setDone(false)
            setOpen(true)
          }}
        >
          {action.label}
        </Button>
      ) : (
        <form noValidate onSubmit={run} onKeyDown={(e) => e.key === "Escape" && !busy && close()} className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-sm">
            {t.typePhrase.replace("{phrase}", () => action.phrase)}
            <Input autoFocus dir="auto" autoComplete="off" spellCheck={false} className="h-10" value={typed} readOnly={busy} onChange={(e) => setTyped(e.target.value)} />
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={close}>
              {t.cancel}
            </Button>
            <Button type="submit" variant="destructive" disabled={!matches} aria-disabled={busy || !matches}>
              {busy ? t.working : action.label}
            </Button>
          </div>
        </form>
      )}
      {failure && (
        <div role="alert" className="text-sm text-destructive">
          {failure}
        </div>
      )}
      <div role="status" className="text-sm empty:hidden">
        {done ? t.done.replace("{name}", () => action.label) : ""}
      </div>
    </div>
  )
}
