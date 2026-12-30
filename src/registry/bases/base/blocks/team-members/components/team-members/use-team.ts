"use client"

import * as React from "react"

import type { Done, TeamInvitation, TeamMember } from "./types"

export type LockReason = "you" | "lastOwner" | "protectedRole"

type Change = { from: string; to: string }

type Options = {
  members: TeamMember[]
  invitations: TeamInvitation[]
  currentUserId: string
  grantable: string[]
  ownerRole: string
}

function without<T>(all: Record<string, T>, ids: string[]) {
  return Object.fromEntries(Object.entries(all).filter(([id]) => !ids.includes(id)))
}

/**
 * What is on screen: your props, plus changes the server has accepted and you have
 * not sent back yet. As soon as your props move, they win.
 */
export function useTeam({ members, invitations, currentUserId, grantable, ownerRole }: Options) {
  const [changes, setChanges] = React.useState<Record<string, Change>>({})
  const [gone, setGone] = React.useState<string[]>([])
  const [busy, setBusy] = React.useState<string[]>([])
  const [failures, setFailures] = React.useState<Record<string, string>>({})
  const writing = React.useRef(new Set<string>())

  // Forget a change once the props have moved on, so it can never come back.
  const stale = Object.keys(changes).filter(
    (id) => members.find((m) => m.id === id)?.role !== changes[id].from
  )
  if (stale.length) {
    setChanges((all) => without(all, stale))
  }
  const left = gone.filter(
    (id) => !members.some((m) => m.id === id) && !invitations.some((i) => i.id === id)
  )
  if (left.length) setGone((all) => all.filter((id) => !left.includes(id)))

  const shown = members
    .filter((m) => !gone.includes(m.id))
    .map((m) => (changes[m.id]?.from === m.role ? { ...m, role: changes[m.id].to } : m))

  // An owner with a change or removal on its way is not one to rely on.
  const sureOwner = (m: TeamMember) => m.role === ownerRole && !busy.includes(m.id)

  function locked(member: TeamMember): LockReason | null {
    if (member.id === currentUserId) return "you"
    if (member.role === ownerRole && !shown.some((m) => m.id !== member.id && sureOwner(m))) {
      return "lastOwner"
    }
    return grantable.includes(member.role) ? null : "protectedRole"
  }

  /** One write at a time per item, so a double click acts once. */
  async function write(id: string, fallback: string, call: () => Promise<Done>) {
    if (writing.current.has(id)) return false
    writing.current.add(id)
    setBusy([...writing.current])
    setFailures((all) => without(all, [id]))
    let result: Done
    try {
      result = await call()
    } catch {
      result = { ok: false }
    }
    writing.current.delete(id)
    setBusy([...writing.current])
    if (!result.ok) {
      const message = result.error ?? fallback
      setFailures((all) => ({ ...all, [id]: message }))
    }
    return result.ok
  }

  async function setRole(
    member: TeamMember,
    role: string,
    fallback: string,
    call: () => Promise<Done>
  ) {
    if (locked(member) || !grantable.includes(role) || writing.current.has(member.id)) return
    const from = members.find((m) => m.id === member.id)?.role
    if (from === undefined) return
    const before = changes[member.id]
    setChanges((all) => ({ ...all, [member.id]: { from, to: role } }))
    if (await write(member.id, fallback, call)) return
    setChanges((all) =>
      before ? { ...all, [member.id]: before } : without(all, [member.id])
    )
  }

  async function drop(id: string, fallback: string, call: () => Promise<Done>) {
    const ok = await write(id, fallback, call)
    if (ok) setGone((all) => [...all, id])
    return ok
  }

  return {
    members: shown,
    invitations: invitations.filter((i) => !gone.includes(i.id)),
    busy,
    failures,
    locked,
    write,
    setRole,
    drop,
  }
}

export type Team = ReturnType<typeof useTeam>
