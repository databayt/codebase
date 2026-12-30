"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  TeamMembers,
  type TeamInvitation,
  type TeamMember,
} from "@/registry/bases/base/blocks/team-members/components/team-members"

const TEXT = {
  en: {
    roles: ["Owner", "Manager", "Editor", "Viewer"],
    names: ["Noor Vale", "Ilan Brook", "Tessa Moor", "Omar Field"],
    taken: "This address cannot be invited. (Demo: any address starting with “no”.)",
  },
  ar: {
    roles: ["مالك", "مدير", "محرر", "مشاهد"],
    names: ["نور الوادي", "إيلان الجدول", "تالة المرج", "عمر السهل"],
    taken: "لا يمكن دعوة هذا العنوان. (تجربة: كل عنوان يبدأ بـ no.)",
  },
}

const ROLE_IDS = ["owner", "manager", "editor", "viewer"]
const pause = () => new Promise((resolve) => setTimeout(resolve, 500))

export default function TeamMembersDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your database.
  const [members, setMembers] = React.useState(() =>
    ["noor", "ilan", "tessa", "omar"].map((key, i) => ({
      id: key,
      key: i,
      email: `${key}@example.com`,
      role: ["owner", "manager", "editor", "viewer"][i],
    }))
  )
  const [invitations, setInvitations] = React.useState<TeamInvitation[]>([
    { id: "i-1", email: "dana@example.com", role: "editor", invitedAt: "2026-03-09T09:00:00Z" },
  ])
  const shown: TeamMember[] = members.map((m) => ({ ...m, name: t.names[m.key] }))

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <TeamMembers
        members={shown}
        invitations={invitations}
        currentUserId="ilan"
        roles={ROLE_IDS.map((id, i) => ({ id, label: t.roles[i] }))}
        grantable={["manager", "editor", "viewer"]}
        changeRole={async (id, role) => {
          await pause()
          setMembers((all) => all.map((m) => (m.id === id ? { ...m, role } : m)))
          return { ok: true }
        }}
        removeMember={async (id) => {
          await pause()
          setMembers((all) => all.filter((m) => m.id !== id))
          return { ok: true }
        }}
        invite={async ({ emails, role, idempotencyKey }) => {
          await pause()
          const results = emails.map((email) =>
            email.startsWith("no") ? { email, ok: false, error: t.taken } : { email, ok: true }
          )
          const invitedAt = new Date().toISOString()
          setInvitations((all) => [
            ...all,
            ...results
              .filter((r) => r.ok)
              .map((r, i) => ({ id: `${idempotencyKey}-${i}`, email: r.email, role, invitedAt })),
          ])
          return { ok: true, results }
        }}
        resendInvite={async () => {
          await pause()
          return { ok: true }
        }}
        cancelInvite={async (id) => {
          await pause()
          setInvitations((all) => all.filter((i) => i.id !== id))
          return { ok: true }
        }}
      />
    </div>
  )
}
