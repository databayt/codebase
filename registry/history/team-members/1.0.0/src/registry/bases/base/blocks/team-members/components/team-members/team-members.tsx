"use client"

import { useParams } from "next/navigation"

import { cn } from "@/lib/utils"

import {
  TEAM_MEMBERS_DICTIONARY,
  type TeamMembersLang,
  type TeamMembersStrings,
} from "./dictionary"
import { InvitationList } from "./invitation-list"
import { InviteForm } from "./invite-form"
import { MemberList } from "./member-list"
import type { TeamActions, TeamInvitation, TeamMember, TeamRole } from "./types"
import { useTeam } from "./use-team"

export type TeamMembersProps = TeamActions & {
  members: TeamMember[]
  invitations?: TeamInvitation[]
  /** The person looking. They cannot remove or demote themselves here. */
  currentUserId: string
  /** From most to least powerful. */
  roles: TeamRole[]
  /** Role ids this person may give, change and remove. Defaults to all. */
  grantable?: string[]
  /** The last holder of this role cannot be removed or demoted. */
  ownerRole?: string
  defaultInviteRole?: string
  /** IANA name for invitation dates. */
  timeZone?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: TeamMembersLang
  strings?: Partial<TeamMembersStrings>
  className?: string
}

export function TeamMembers({
  members,
  invitations = [],
  currentUserId,
  roles,
  grantable = roles.map((role) => role.id),
  ownerRole = "owner",
  defaultInviteRole,
  timeZone = "UTC",
  lang,
  strings,
  className,
  ...actions
}: TeamMembersProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...TEAM_MEMBERS_DICTIONARY[locale], ...strings }
  const team = useTeam({ members, invitations, currentUserId, grantable, ownerRole })

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="team-members"
      className={cn("@container flex w-full flex-col gap-6 text-start", className)}
    >
      {actions.invite && (
        <InviteForm
          t={t}
          team={team}
          roles={roles}
          grantable={grantable}
          defaultRole={defaultInviteRole}
          invite={actions.invite}
        />
      )}
      <MemberList t={t} team={team} roles={roles} grantable={grantable} actions={actions} />
      <InvitationList t={t} locale={locale} timeZone={timeZone} team={team} roles={roles} actions={actions} />
    </div>
  )
}
