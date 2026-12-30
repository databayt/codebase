export type TeamRole = { id: string; label: string }
export type TeamMember = { id: string; name: string; email: string; role: string }
export type TeamInvitation = {
  id: string
  email: string
  role: string
  /** ISO instant. */
  invitedAt?: string
}

export type Done = { ok: true } | { ok: false; error?: string }

export type InviteRequest = {
  emails: string[]
  role: string
  /** The same on a retry of the same request: send each invitation once. */
  idempotencyKey: string
}

export type InviteResult =
  /** One answer per address. An address left out counts as not sent. */
  | { ok: true; results: { email: string; ok: boolean; error?: string }[] }
  | { ok: false; error?: string }

export type TeamActions = {
  /** Leave a call out to remove that action. */
  changeRole?: (memberId: string, role: string) => Promise<Done>
  removeMember?: (memberId: string) => Promise<Done>
  invite?: (request: InviteRequest) => Promise<InviteResult>
  resendInvite?: (invitationId: string) => Promise<Done>
  cancelInvite?: (invitationId: string) => Promise<Done>
}
