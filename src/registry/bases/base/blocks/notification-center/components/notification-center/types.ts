export type NotificationItem = {
  id: string
  title: string
  body?: string
  /** ISO instant. */
  createdAt: string
  read: boolean
  /** Same-site path, or an http(s) address. */
  href?: string
  actionLabel?: string
}

export type NotificationFilter = "all" | "unread"

export type Done = { ok: true } | { ok: false; error?: string }

export type NotificationPage =
  | {
      ok: true
      items: NotificationItem[]
      /** Pass it back to get the next, older page. Leave out on the last one. */
      cursor?: string
      /** All unread, not only the ones in this page. */
      unread: number
    }
  | { ok: false; error?: string }

export type NotificationPreferences = {
  kinds: { id: string; label: string; description?: string }[]
  channels: { id: string; label: string }[]
  /** `values[kindId][channelId]` */
  values: Record<string, Record<string, boolean>>
  /** Channel ids per kind that the person cannot change. */
  fixed?: Record<string, string[]>
}

export type PreferenceChange = { kind: string; channel: string; enabled: boolean }

export type NotificationActions = {
  loadNotifications: (query: {
    filter: NotificationFilter
    cursor?: string
  }) => Promise<NotificationPage>
  /** Leave a call out to remove that action. */
  markRead?: (id: string) => Promise<Done>
  /** Mark everything created at or before `upTo`. Later arrivals stay unread. */
  markAllRead?: (input: { upTo: string }) => Promise<Done>
  /** Call `onChange` when something is new. Return the way to stop. */
  subscribe?: (onChange: () => void) => () => void
  loadPreferences?: () => Promise<
    { ok: true; preferences: NotificationPreferences } | { ok: false; error?: string }
  >
  savePreference?: (change: PreferenceChange) => Promise<Done>
}
