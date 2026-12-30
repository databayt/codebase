"use client"

import * as React from "react"
import { Loader2, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

import type { TeamMembersStrings } from "./dictionary"
import { fill, looksLikeEmail, newKey, normalEmail, splitEmails } from "./logic"
import type { InviteResult, TeamActions, TeamRole } from "./types"
import type { Team } from "./use-team"

type InviteProps = {
  t: TeamMembersStrings
  team: Team
  roles: TeamRole[]
  grantable: string[]
  defaultRole?: string
  invite: NonNullable<TeamActions["invite"]>
}

export function InviteForm({ t, team, roles, grantable, defaultRole, invite }: InviteProps) {
  const id = React.useId()
  const [text, setText] = React.useState("")
  const [picked, setPicked] = React.useState(defaultRole ?? "")
  const [busy, setBusy] = React.useState(false)
  const [problems, setProblems] = React.useState<{ email: string; reason: string }[]>([])
  const [error, setError] = React.useState("")
  const [sent, setSent] = React.useState(0)
  const sending = React.useRef(false)
  const keys = React.useRef(new Map<string, string>())
  const offered = roles.filter((role) => grantable.includes(role.id))
  // Without a choice, the last role: list yours from most to least powerful.
  const role = offered.some((r) => r.id === picked) ? picked : (offered.at(-1)?.id ?? "")
  const typed = new Set(splitEmails(text).map(normalEmail))
  const open = problems.filter((problem) => typed.has(normalEmail(problem.email)))

  if (!offered.length) return null

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (sending.current) return
    setError("")
    setSent(0)
    const members = new Set(team.members.map((m) => normalEmail(m.email)))
    const invited = new Set(team.invitations.map((i) => normalEmail(i.email)))
    const refused: typeof problems = []
    const emails: string[] = []
    for (const word of splitEmails(text)) {
      const email = normalEmail(word)
      const reason = !looksLikeEmail(email)
        ? t.badEmail
        : members.has(email)
          ? t.isMember
          : invited.has(email)
            ? t.isInvited
            : ""
      if (reason) refused.push({ email: word, reason })
      else emails.push(email)
    }
    setProblems(refused)
    if (!emails.length) return void (!refused.length && setError(t.needEmail))

    const signature = JSON.stringify([role, [...emails].sort()])
    const idempotencyKey = keys.current.get(signature) ?? newKey()
    keys.current.set(signature, idempotencyKey)
    sending.current = true
    setBusy(true)
    let result: InviteResult
    try {
      result = await invite({ emails, role, idempotencyKey })
    } catch {
      result = { ok: false }
    }
    sending.current = false
    setBusy(false)
    if (!result.ok) return setError(result.error ?? t.inviteFailed)
    // Answered: asking again for what failed is a new request.
    keys.current.delete(signature)
    const answers = new Map(result.results.map((r) => [normalEmail(r.email), r]))
    const accepted = new Set(emails.filter((email) => answers.get(email)?.ok))
    const failed = emails
      .filter((email) => !accepted.has(email))
      .map((email) => ({ email, reason: answers.get(email)?.error ?? t.notInvited }))
    setProblems([...refused, ...failed])
    setSent(accepted.size)
    // Only what was accepted leaves the box, whatever was typed meanwhile.
    if (accepted.size) {
      setText((now) =>
        splitEmails(now)
          .filter((word) => !accepted.has(normalEmail(word)))
          .join(", ")
      )
    }
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-3 rounded-lg border p-4">
      <div className="text-sm font-semibold">{t.inviteTitle}</div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-emails`} className="text-sm font-medium">
          {t.emails}
        </label>
        <Textarea
          id={`${id}-emails`}
          dir="ltr"
          rows={2}
          value={text}
          onChange={(event) => setText(event.target.value)}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={open.length > 0 || !!error}
          aria-describedby={`${id}-hint`}
          className="min-h-20 text-base"
        />
        <div id={`${id}-hint`} className="text-sm text-muted-foreground">
          {t.emailsHint}
        </div>
      </div>
      {open.length > 0 && (
        <div role="alert">
          <ul className="m-0 list-none p-0 text-sm text-destructive">
            {open.map((problem) => (
              <li key={problem.email} className="m-0 break-words">
                <bdi dir="ltr">{problem.email}</bdi>: {problem.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <div role="alert" className="text-sm text-destructive">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-role`} className="text-sm font-medium">
            {t.inviteAs}
          </label>
          <NativeSelect id={`${id}-role`} value={role} onChange={(event) => setPicked(event.target.value)}>
            {offered.map((r) => (
              <NativeSelectOption key={r.id} value={r.id}>
                {r.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit" aria-disabled={busy} className="h-10">
          {busy ? (
            <Loader2 aria-hidden className="motion-safe:animate-spin" />
          ) : (
            <Send aria-hidden className="rtl:-scale-x-100" />
          )}
          {busy ? t.sending : t.send}
        </Button>
      </div>
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {sent ? fill(t.sent, "count", sent) : ""}
      </div>
    </form>
  )
}
