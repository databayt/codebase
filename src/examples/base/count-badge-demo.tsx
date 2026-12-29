import { BellIcon, InboxIcon, MailIcon } from "lucide-react"

import { CountBadge } from "@/components/atom/count-badge"

export default function CountBadgeDemo() {
  return (
    <div className="flex items-center gap-10">
      <CountBadge count={3}>
        <BellIcon className="size-6" />
      </CountBadge>
      <CountBadge count={128}>
        <MailIcon className="size-6" />
      </CountBadge>
      <CountBadge count={0}>
        <InboxIcon className="size-6" />
      </CountBadge>
    </div>
  )
}
