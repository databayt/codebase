"use client"

import * as React from "react"

import { contentOf, newKey, toContent } from "./text"
import type { Article, ArticleContent, Mark, SaveAction, SaveRequest, SaveResult } from "./types"

type State = {
  seen: string
  /** Goes up when the app hands over another article. */
  epoch: number
  id?: string
  version: number
  status: Article["status"]
  publishAt?: string
  form: ArticleContent
  /** The content the server has. */
  known: string
  /** Content sent lately, to recognise our own writing when it comes back. */
  sent: string[]
  conflict: Article | null
}

export type Copy = { version: number; form: ArticleContent; key?: string }
export type Failure = { content: string; action: SaveAction; publishAt?: string; error?: string }

const open = (article: Article, epoch: number): State => ({
  seen: JSON.stringify(article),
  epoch,
  id: article.id,
  version: article.version,
  status: article.status,
  publishAt: article.publishAt,
  form: toContent(article),
  known: contentOf(article),
  sent: [],
  conflict: null,
})

/** The app's data against what is on screen. It never overwrites unsaved writing. */
function receive(now: State, article: Article, seen: string): State {
  const theirs = contentOf(article)
  const ours = now.sent.includes(theirs)
  // A first save may show up under its new id before the call has answered.
  if (article.id !== now.id && !(!now.id && ours)) return open(article, now.epoch + 1)
  if (article.version < now.version) return { ...now, seen }
  const record = { seen, id: article.id, version: article.version, status: article.status, publishAt: article.publishAt, known: theirs }
  const mine = contentOf(now.form)
  if (theirs === now.known || ours || theirs === mine) return { ...now, ...record, conflict: null }
  if (mine === now.known) return { ...now, ...record, form: toContent(article), conflict: null }
  return { ...now, seen, conflict: article }
}

const soundMark = (mark: Mark | null) =>
  typeof mark?.from === "number" && typeof mark.to === "number" && (mark.type !== "link" || typeof mark.href === "string")

/** A copy from the device is read as untrusted data. */
function readCopy(key: string): Copy | null {
  try {
    const copy = JSON.parse(window.localStorage.getItem(key) ?? "null") as Copy | null
    const form = copy?.form
    const sound =
      typeof copy?.version === "number" &&
      typeof form?.title === "string" &&
      typeof form.slug === "string" &&
      typeof form.summary === "string" &&
      Array.isArray(form.blocks) &&
      form.blocks.every(
        (b) =>
          typeof b?.id === "string" &&
          (b.type === "divider" ||
            (b.type === "image"
              ? typeof b.url === "string" && typeof b.alt === "string"
              : typeof b.text === "string" && (b.type === "code" || (Array.isArray(b.marks) && b.marks.every(soundMark)))))
      ) &&
      (form.cover === null || (typeof form.cover?.url === "string" && typeof form.cover.alt === "string"))
    return sound ? copy : null
  } catch {
    return null
  }
}

function writeCopy(key: string, copy: Copy | null) {
  try {
    if (copy) window.localStorage.setItem(key, JSON.stringify(copy))
    else window.localStorage.removeItem(key)
  } catch {
    // Full or blocked storage: the writing is still on screen and still saves.
  }
}

type Options = {
  article: Article
  onSave: (request: SaveRequest) => Promise<SaveResult>
  autosaveMs: number
  storageKey: string
}

export function useArticle({ article, onSave, autosaveMs, storageKey }: Options) {
  const [state, setState] = React.useState(() => open(article, 0))
  const seen = JSON.stringify(article)
  if (state.seen !== seen) setState(receive(state, article, seen))

  const [saving, setSaving] = React.useState<SaveAction | "">("")
  const [failure, setFailure] = React.useState<Failure | null>(null)
  const [offer, setOffer] = React.useState<{ key: string; copy: Copy } | null>(null)
  const [readFor, setReadFor] = React.useState(-1)
  const content = contentOf(state.form)
  const dirty = content !== state.known
  const key = `${storageKey}:${state.id ?? "new"}`

  // Calls, timers and leaving the page all need the newest state.
  const latest = React.useRef({ state, onSave })
  React.useLayoutEffect(() => {
    latest.current = { state, onSave }
  })
  const update = React.useCallback((change: (now: State) => State) => {
    latest.current.state = change(latest.current.state)
    setState(change)
  }, [])

  const create = React.useRef<{ key: string; lost: boolean } | null>(null)
  const running = React.useRef(false)
  const doing = React.useRef("")
  const after = React.useRef<{ action: SaveAction; publishAt?: string } | null>(null)
  const parting = React.useRef(false)
  // Another article: neither the key nor what was asked for belongs to it.
  React.useLayoutEffect(() => {
    create.current = null
    after.current = null
    parting.current = false
  }, [state.epoch])

  async function send(action: SaveAction, publishAt?: string) {
    if (running.current) {
      // One write at a time. What was asked for meanwhile runs next, unless
      // it is exactly what is already on its way.
      const same = doing.current === JSON.stringify([action, publishAt, contentOf(latest.current.state.form)])
      if (action !== "save" && !same) after.current = { action, publishAt }
      return
    }
    running.current = true
    let next: { action: SaveAction; publishAt?: string } | null = { action, publishAt }
    let echoes = 0
    while (next) {
      const now = latest.current.state
      const { action, publishAt } = next
      next = null
      const sending = contentOf(now.form)
      if (now.conflict || (action === "save" && sending === now.known)) break
      if (!now.id) create.current ??= { key: newKey(), lost: false }
      const attempt = now.id ? null : create.current
      doing.current = JSON.stringify([action, publishAt, sending])
      // A refused or lost write keeps what was asked for, so Retry does that.
      const fail = (error?: string) => {
        const asked = after.current ?? { action, publishAt }
        setFailure({ content: sending, ...asked, error })
      }
      update((s) => ({ ...s, sent: [...s.sent.filter((c) => c !== sending), sending].slice(-8) }))
      setSaving(action)
      setFailure(null)

      let result: SaveResult | null
      try {
        result = await latest.current.onSave({
          article: now.form,
          id: now.id,
          version: now.version,
          action,
          publishAt,
          idempotencyKey: attempt?.key,
        })
      } catch {
        result = null
      }
      // Another article is on screen now: this answer is not about it.
      if (latest.current.state.epoch !== now.epoch) {
        next = after.current
        after.current = null
        continue
      }

      if (!result) {
        if (attempt) create.current = { ...attempt, lost: true }
        fail()
      } else if (result.ok) {
        const { id, version, status, publishAt: at } = result
        // After a lost answer the server may return the first record it made,
        // which is older than what was just sent: save once more.
        const stale = !!attempt?.lost
        create.current = null
        update((s) =>
          version < s.version ? { ...s, id } : { ...s, id, version, status, publishAt: at, known: stale ? "" : sending }
        )
      } else if (result.conflict) {
        const theirs = result.article
        const written = contentOf(theirs)
        if (latest.current.state.sent.includes(written) && echoes++ < 1) {
          // Our own earlier save, whose answer was lost.
          update((s) => ({ ...s, version: theirs.version, known: written, status: theirs.status }))
          next = { action, publishAt }
          continue
        }
        update((s) => ({ ...s, conflict: theirs }))
      } else {
        if (attempt && !attempt.lost) create.current = null
        fail(result.error)
      }
      if (result?.ok) next = after.current
      after.current = null
      // The page was being left while this was on its way: send the rest too.
      const s = latest.current.state
      if (!next && parting.current && s.status === "draft" && !s.conflict && contentOf(s.form) !== s.known) next = { action: "save" }
      parting.current = false
    }
    running.current = false
    doing.current = ""
    setSaving("")
  }

  const save = React.useRef(send)
  React.useLayoutEffect(() => {
    save.current = send
  })

  // A published article changes only when somebody says so.
  const automatic = state.status === "draft" && dirty && !state.conflict && !offer
  React.useEffect(() => {
    if (!automatic || saving || failure?.content === content) return
    const timer = window.setTimeout(() => void save.current("save"), autosaveMs)
    return () => window.clearTimeout(timer)
  }, [automatic, saving, failure, content, autosaveMs])

  // The last chance to send: whatever failed or is still waiting goes now.
  React.useEffect(() => {
    const flush = () => {
      const now = latest.current.state
      if (now.status !== "draft" || now.conflict || contentOf(now.form) === now.known) return
      if (running.current) parting.current = true
      else void save.current("save")
    }
    const hidden = () => document.visibilityState === "hidden" && flush()
    window.addEventListener("pagehide", flush)
    document.addEventListener("visibilitychange", hidden)
    return () => {
      window.removeEventListener("pagehide", flush)
      document.removeEventListener("visibilitychange", hidden)
      flush()
    }
  }, [])

  // The device copy is read first, and nothing is written over it before then.
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const now = latest.current.state
      const key = `${storageKey}:${now.id ?? "new"}`
      const copy = readCopy(key)
      setOffer(copy && contentOf(copy.form) !== contentOf(now.form) ? { key, copy } : null)
      setReadFor(now.epoch)
    })
    return () => window.clearTimeout(timer)
  }, [state.epoch, storageKey])

  const written = React.useRef({ key: "", epoch: -1 })
  React.useEffect(() => {
    if (readFor !== state.epoch || offer) return
    // The article got its id: the copy filed under "new" is finished with.
    if (written.current.epoch === state.epoch && written.current.key !== key) writeCopy(written.current.key, null)
    written.current = { key, epoch: state.epoch }
    writeCopy(key, dirty ? { version: state.version, form: state.form, key: create.current?.key } : null)
  }, [readFor, offer, key, dirty, state.epoch, state.version, state.form, saving])

  React.useEffect(() => {
    if (!dirty && !saving) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [dirty, saving])

  return {
    ...state,
    dirty,
    saving,
    failure,
    offer: offer?.copy,
    send,
    edit: (change: (form: ArticleContent) => ArticleContent) => update((s) => ({ ...s, form: change(s.form) })),
    restore() {
      if (!offer) return
      const { copy } = offer
      if (copy.key) create.current = { key: copy.key, lost: true }
      // Written before the latest save: ask which to keep before anything is sent.
      update((s) => ({ ...s, form: copy.form, conflict: copy.version < s.version ? article : s.conflict }))
      setOffer(null)
    },
    discard() {
      if (offer) writeCopy(offer.key, null)
      setOffer(null)
    },
    takeTheirs() {
      update((s) => (s.conflict ? { ...open(s.conflict, s.epoch), seen: s.seen } : s))
      setFailure(null)
    },
    keepMine() {
      update((s) =>
        s.conflict
          ? { ...s, version: s.conflict.version, status: s.conflict.status, publishAt: s.conflict.publishAt, known: contentOf(s.conflict), conflict: null }
          : s
      )
      setFailure(null)
    },
  }
}
