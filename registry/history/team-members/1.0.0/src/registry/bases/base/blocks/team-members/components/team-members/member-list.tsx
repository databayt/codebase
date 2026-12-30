"use client"

import * as React from "react"
import { Search, UserMinus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

import type { TeamMembersStrings } from "./dictionary"
import { fill, matches } from "./logic"
import type { TeamActions, TeamMember, TeamRole } from "./types"
import type { Team } from "./use-team"

const COLUMNS = "@2xl:grid @2xl:grid-cols-[minmax(0,1fr)_13rem_8rem] @2xl:items-center @2xl:gap-3"

type ListProps = {
  t: TeamMembersStrings
  team: Team
  roles: TeamRole[]
  grantable: string[]
  actions: TeamActions
}

export function MemberList({ t, team, roles, grantable, actions }: ListProps) {
  const [query, setQuery] = React.useState("")
  const [asking, setAsking] = React.useState<string | null>(null)
  const [removed, setRemoved] = React.useState("")
  const search = React.useRef<HTMLInputElement>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const found = team.members.filter((member) => matches(member, query))
  // The member being asked about has left: drop the question.
  if (asking !== null && !team.members.some((member) => member.id === asking)) setAsking(null)

  const roleLabel = (id: string) => roles.find((role) => role.id === id)?.label ?? id

  function keep(id: string) {
    setAsking(null)
    requestAnimationFrame(() =>
      [...(root.current?.querySelectorAll<HTMLElement>("[data-remove]") ?? [])]
        .find((el) => el.dataset.remove === id)
        ?.focus()
    )
  }

  async function remove(member: TeamMember) {
    if (team.locked(member)) return
    setRemoved("")
    const ok = await team.drop(member.id, t.removeFailed, () => actions.removeMember!(member.id))
    if (!ok) return
    setRemoved(fill(t.removed, "name", member.name))
    search.current?.focus()
  }

  return (
    <div ref={root} className="flex flex-col gap-3">
      <div role="search" className="relative">
        <Search aria-hidden className="pointer-events-none absolute start-3 top-3.5 size-4 text-muted-foreground" />
        <Input
          ref={search}
          type="search"
          dir="auto"
          aria-label={t.search}
          placeholder={t.search}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 ps-9 text-base"
        />
      </div>
      <div role="status" className="sr-only">
        {query.trim() ? fill(t.found, "count", found.length) : ""}
      </div>
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {removed}
      </div>

      {!found.length ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {team.members.length ? t.none : t.empty}
        </div>
      ) : (
        <div role="table" aria-label={t.members} className="flex flex-col gap-2 @2xl:gap-0 @2xl:rounded-lg @2xl:border">
          <div role="rowgroup" className="sr-only @2xl:not-sr-only">
            <div role="row" className={cn("border-b px-3 py-2 text-xs font-medium text-muted-foreground", COLUMNS)}>
              <div role="columnheader">{t.member}</div>
              <div role="columnheader">{t.role}</div>
              <div role="columnheader" className="text-end">
                {t.actions}
              </div>
            </div>
          </div>
          <div role="rowgroup" className="contents">
            {found.map((member) => {
              const reason = team.locked(member)
              const working = team.busy.includes(member.id)
              return (
                <div
                  key={member.id}
                  role="row"
                  data-member={member.id}
                  className={cn(
                    "flex flex-col gap-3 rounded-lg border p-3 @2xl:rounded-none @2xl:border-0 @2xl:border-b @2xl:last:border-b-0",
                    COLUMNS
                  )}
                >
                  <div role="cell" className="flex min-w-0 items-center gap-3">
                    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium uppercase">
                      {Array.from(member.name.trim() || member.email)[0]}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        <bdi>{member.name}</bdi>
                      </div>
                      <div className="truncate text-sm text-muted-foreground">
                        <bdi dir="ltr">{member.email}</bdi>
                      </div>
                    </div>
                  </div>
                  <div role="cell" className="text-sm">
                    {actions.changeRole && !reason ? (
                      <NativeSelect
                        aria-label={fill(t.roleOf, "name", member.name)}
                        aria-busy={working}
                        value={member.role}
                        onChange={(event) => {
                          const role = event.target.value
                          void team.setRole(member, role, t.changeFailed, () =>
                            actions.changeRole!(member.id, role)
                          )
                        }}
                        className="w-full"
                      >
                        {roles
                          .filter((role) => grantable.includes(role.id))
                          .map((role) => (
                            <NativeSelectOption key={role.id} value={role.id}>
                              {role.label}
                            </NativeSelectOption>
                          ))}
                      </NativeSelect>
                    ) : (
                      <div>{roleLabel(member.role)}</div>
                    )}
                    {reason && <div className="text-xs text-muted-foreground">{t[reason]}</div>}
                  </div>
                  <div role="cell" className="flex justify-end empty:hidden @2xl:empty:flex">
                    {actions.removeMember && !reason && asking !== member.id && (
                      <Button
                        type="button"
                        variant="ghost"
                        data-remove={member.id}
                        aria-label={fill(t.removeName, "name", member.name)}
                        aria-disabled={working}
                        onClick={() => !working && setAsking(member.id)}
                        className="h-10 text-destructive"
                      >
                        <UserMinus aria-hidden />
                        {t.remove}
                      </Button>
                    )}
                  </div>
                  {asking === member.id && actions.removeMember && !reason && (
                    <div
                      role="cell"
                      aria-colspan={3}
                      onKeyDown={(event) => event.key === "Escape" && keep(member.id)}
                      className="col-span-full flex flex-wrap items-center justify-end gap-2 rounded-md bg-muted p-2 text-sm"
                    >
                      <div className="me-auto">{fill(t.removeAsk, "name", member.name)}</div>
                      <Button type="button" variant="outline" autoFocus onClick={() => keep(member.id)} className="h-10">
                        {t.keep}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        aria-disabled={working}
                        onClick={() => void remove(member)}
                        className="h-10"
                      >
                        {t.confirm}
                      </Button>
                    </div>
                  )}
                  {team.failures[member.id] && (
                    <div role="cell" aria-colspan={3} className="col-span-full">
                      <div role="alert" className="text-sm text-destructive">
                        {team.failures[member.id]}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
