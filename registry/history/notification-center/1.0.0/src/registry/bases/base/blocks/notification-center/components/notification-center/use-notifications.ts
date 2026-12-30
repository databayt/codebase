"use client"

import * as React from "react"

import { mergePage, time } from "./logic"
import type {
  Done,
  NotificationActions,
  NotificationFilter,
  NotificationItem,
  NotificationPage,
} from "./types"

async function settle<T extends { ok: boolean }>(call: () => Promise<T>) {
  try {
    return await call()
  } catch {
    return { ok: false as const, error: undefined }
  }
}

type List = {
  filter: NotificationFilter
  items: NotificationItem[]
  cursor?: string
  loaded: boolean
  error?: string | true
  /** When the last answer arrived: what "today" means on screen. */
  now: number
}

const fresh = (filter: NotificationFilter): List => ({ filter, items: [], loaded: false, now: 0 })

/** The list, the unread count and the read marks, without any markup. */
export function useNotifications(options: NotificationActions) {
  const calls = React.useRef(options)
  React.useEffect(() => {
    calls.current = options
  })

  const [list, setList] = React.useState(() => fresh("all"))
  const [unread, setUnread] = React.useState(0)
  const [risen, setRisen] = React.useState(0)
  const [failure, setFailure] = React.useState<string | true>()
  const [writing, setWriting] = React.useState<{ ids: string[]; all: boolean }>({ ids: [], all: false })
  const [loadingMore, setLoadingMore] = React.useState(false)

  // Kept in refs: answers must be judged against now, not against their render.
  const live = React.useRef({
    filter: "all" as NotificationFilter,
    /** Goes up when the filter changes. */
    epoch: 0,
    /** Goes up with every refresh, so only the newest one answers. */
    latest: 0,
    one: new Set<string>(),
    all: null as number | null,
    /** Read here, so the unread view does not pull them away mid-look. */
    readHere: new Set<string>(),
    unread: null as number | null,
    more: false,
    paged: false,
  })

  const marked = (item: NotificationItem) =>
    live.current.one.has(item.id) || (live.current.all !== null && time(item) <= live.current.all)
  const overlay = (items: NotificationItem[]) =>
    items.map((item) => (!item.read && marked(item) ? { ...item, read: true } : item))

  const count = (next: number) => {
    // A fall clears the announcement, so the same number can be said again.
    if (next < (live.current.unread ?? 0)) setRisen(0)
    live.current.unread = next
    setUnread(next)
  }

  const refresh = React.useCallback(async () => {
    const at = live.current
    const mine = ++at.latest
    const { filter } = at
    const page: NotificationPage = await settle(() => calls.current.loadNotifications({ filter }))
    if (mine !== at.latest) return
    if (!page.ok) {
      setList((old) => ({ ...old, loaded: true, error: page.error ?? true }))
      return
    }
    const items = overlay(page.items)
    // A write on its way is not in the server's count yet.
    const hidden = page.items.filter((item) => !item.read && marked(item)).length
    const next =
      at.all !== null ? items.filter((item) => !item.read).length : Math.max(0, page.unread - hidden)
    if (at.unread !== null && next > at.unread) setRisen(next)
    count(next)
    const paged = at.paged && page.cursor !== undefined
    setList((old) => ({
      filter,
      items: mergePage(
        old.items,
        items,
        page.cursor !== undefined,
        (item) => filter === "unread" && at.readHere.has(item.id)
      ),
      cursor: paged ? old.cursor : page.cursor,
      loaded: true,
      now: Date.now(),
    }))
    // `overlay` and `count` only touch refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    void refresh()
  }, [refresh])

  // Held in a ref, so an inline function does not subscribe again on every render.
  const subscribed = Boolean(options.subscribe)
  React.useEffect(() => calls.current.subscribe?.(() => void refresh()), [subscribed, refresh])

  function show(filter: NotificationFilter) {
    const at = live.current
    if (at.filter === filter) return
    at.filter = filter
    at.epoch++
    at.paged = false
    at.more = false
    at.readHere.clear()
    setLoadingMore(false)
    setList(fresh(filter))
    void refresh()
  }

  async function loadMore() {
    const at = live.current
    const { epoch, filter } = at
    const cursor = list.cursor
    if (at.more || cursor === undefined) return
    at.more = true
    setLoadingMore(true)
    setFailure(undefined)
    const page: NotificationPage = await settle(() =>
      calls.current.loadNotifications({ filter, cursor })
    )
    if (epoch !== at.epoch) return
    at.more = false
    setLoadingMore(false)
    if (!page.ok) return setFailure(page.error ?? true)
    at.paged = true
    setList((old) => {
      const seen = new Set(old.items.map((item) => item.id))
      const older = overlay(page.items).filter((item) => !seen.has(item.id))
      return { ...old, items: [...old.items, ...older], cursor: page.cursor }
    })
  }

  const paint = (ids: Set<string>, read: boolean) =>
    setList((old) => ({
      ...old,
      items: old.items.map((item) => (ids.has(item.id) ? { ...item, read } : item)),
    }))

  async function write(ids: Set<string>, removed: number, call: () => Promise<Done>) {
    const at = live.current
    setFailure(undefined)
    setWriting({ ids: [...at.one], all: at.all !== null })
    ids.forEach((id) => at.readHere.add(id))
    paint(ids, true)
    count(Math.max(0, (at.unread ?? 0) - removed))
    const result = await settle(call)
    return () => {
      setWriting({ ids: [...at.one], all: at.all !== null })
      if (!result.ok) {
        ids.forEach((id) => at.readHere.delete(id))
        paint(ids, false)
        count((at.unread ?? 0) + removed)
        setFailure(result.error ?? true)
      }
      // Whatever was loading started before this write ended: ask again.
      void refresh()
    }
  }

  async function markRead(id: string) {
    const at = live.current
    const item = list.items.find((entry) => entry.id === id)
    if (!item || item.read || at.all !== null || at.one.has(id) || !calls.current.markRead) return
    at.one.add(id)
    const finish = await write(new Set([id]), 1, () => calls.current.markRead!(id))
    at.one.delete(id)
    finish()
  }

  async function markAll() {
    const at = live.current
    if (at.all !== null || at.one.size || !list.items.length || !calls.current.markAllRead) return
    const newest = list.items.reduce((a, b) => (time(b) > time(a) ? b : a))
    at.all = time(newest)
    const ids = new Set(list.items.filter((item) => !item.read).map((item) => item.id))
    const finish = await write(ids, at.unread ?? 0, () =>
      calls.current.markAllRead!({ upTo: newest.createdAt })
    )
    at.all = null
    finish()
  }

  return {
    ...list,
    unread,
    /** The count at the last rise, for a polite announcement. Zero when quiet. */
    risen,
    failure,
    writing,
    loadingMore,
    refresh,
    show,
    loadMore,
    markRead,
    markAll,
  }
}

export type NotificationList = ReturnType<typeof useNotifications>
