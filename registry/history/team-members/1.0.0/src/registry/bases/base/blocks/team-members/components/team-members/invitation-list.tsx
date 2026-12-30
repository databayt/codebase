"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"

import type { TeamMembersStrings } from "./dictionary"
import { fill } from "./logic"
import type { TeamActions, TeamRole } from "./types"
import type { Team } from "./use-team"

type InvitationProps = {
  t: TeamMembersStrings
  locale: string
  timeZone: string
  team: Team
  roles: TeamRole[]
  actions: TeamActions
}

export function InvitationList({ t, locale, timeZone, team, roles, actions }: InvitationProps) {
  const [resent, setResent] = React.useState<string[]>([])
  const heading = React.useRef<HTMLDivElement>(null)
  if (!team.invitations.length) return null

  const date = (iso: string) => {
    const at = Date.parse(iso)
    if (Number.isNaN(at)) return ""
    return new Intl.DateTimeFormat(`${locale}-u-ca-gregory`, {
      timeZone,
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(at)
  }

  async function resend(id: string) {
    setResent((all) => all.filter((entry) => entry !== id))
    const ok = await team.write(id, t.resendFailed, () => actions.resendInvite!(id))
    if (ok) setResent((all) => [...all, id])
  }

  async function cancel(id: string) {
    const root = heading.current?.closest("[data-slot=team-members]")
    const last = team.invitations.length === 1
    const ok = await team.drop(id, t.cancelFailed, () => actions.cancelInvite!(id))
    if (!ok) return
    // The last one takes this heading with it.
    if (last) root?.querySelector<HTMLElement>("input[type=search]")?.focus()
    else heading.current?.focus()
  }

  return (
    <div className="flex flex-col gap-2">
      <div ref={heading} tabIndex={-1} className="rounded-sm text-sm font-semibold outline-none">
        {t.pending}
      </div>
      <ul className="m-0 list-none divide-y rounded-lg border p-0">
        {team.invitations.map((invitation) => {
          const working = team.busy.includes(invitation.id)
          const invitedAt = invitation.invitedAt && date(invitation.invitedAt)
          return (
            <li key={invitation.id} data-invitation={invitation.id} className="m-0 flex flex-wrap items-center gap-2 p-3">
              <div className="me-auto min-w-0 text-sm">
                <div className="truncate font-medium">
                  <bdi dir="ltr">{invitation.email}</bdi>
                </div>
                <div className="text-muted-foreground">
                  {roles.find((r) => r.id === invitation.role)?.label ?? invitation.role}
                  {invitedAt && ` · ${fill(t.invitedOn, "date", invitedAt)}`}
                </div>
              </div>
              {actions.resendInvite && (
                <Button
                  type="button"
                  variant="outline"
                  aria-label={fill(t.resendTo, "email", invitation.email)}
                  aria-disabled={working}
                  onClick={() => void resend(invitation.id)}
                  className="h-10"
                >
                  {t.resend}
                </Button>
              )}
              {actions.cancelInvite && (
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={fill(t.cancelFor, "email", invitation.email)}
                  aria-disabled={working}
                  onClick={() => void cancel(invitation.id)}
                  className="h-10 text-destructive"
                >
                  {t.cancel}
                </Button>
              )}
              <div role="status" className="w-full text-sm text-muted-foreground empty:hidden">
                {resent.includes(invitation.id) ? t.resent : ""}
              </div>
              {team.failures[invitation.id] && (
                <div role="alert" className="w-full text-sm text-destructive">
                  {team.failures[invitation.id]}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
