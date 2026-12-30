"use client"

import * as React from "react"

import { contentOf, merge, missingFields, newKey, read, toForm, type Form } from "./logic"
import type {
  FieldErrors,
  FieldId,
  Listing,
  ListingSaveRequest,
  ListingSaveResult,
  ListingStatusRequest,
  ListingStatusResult,
} from "./types"

export type UseListingEditorOptions = {
  /** Leave out to create one. */
  listing?: Listing
  save: (request: ListingSaveRequest) => Promise<ListingSaveResult>
  publish: (request: ListingStatusRequest) => Promise<ListingStatusResult>
  unpublish: (request: ListingStatusRequest) => Promise<ListingStatusResult>
  /** The kinds on offer: a stored kind no longer among them counts as missing. */
  types?: { id: string }[]
  /** Photos needed before publishing. */
  minPhotos?: number
}

type State = {
  seen: string
  /** Moves on when another listing takes this one's place. */
  epoch: number
  id?: string
  version: number
  status: Listing["status"]
  form: Form
  /** The form as the app last had it. */
  base: Form
  /** The content of the last save on its way. */
  sent: string
  /** A newer copy stored by someone else, waiting for the user to decide. */
  conflict: Listing | null
}

export type Busy = "" | "save" | "publish" | "unpublish"
type Ui = {
  epoch: number
  busy: Busy
  failure: string
  notice: "" | "saved" | "published" | "unpublished" | "merged"
  errors: FieldErrors
  /** Fields changed both here and in the newer copy, after keeping mine. */
  both: FieldId[]
}

const quiet = (epoch: number): Ui => ({
  epoch,
  busy: "",
  failure: "",
  notice: "",
  errors: {},
  both: [],
})

export function useListingEditor(options: UseListingEditorOptions, places: number) {
  const { listing, minPhotos = 1 } = options

  function start(epoch: number, from: Listing | undefined, seen: string): State {
    const form = toForm(from, places)
    return {
      seen,
      epoch,
      id: from?.id,
      version: from?.version ?? 0,
      status: from?.status ?? "draft",
      form,
      base: form,
      sent: "",
      conflict: null,
    }
  }

  const seen = JSON.stringify(listing ?? null)
  const [state, setState] = React.useState<State>(() => start(0, listing, seen))
  if (state.seen !== seen) setState(adopt(state))

  /** What a change in the app's listing does to what is on screen. */
  function adopt(now: State): State {
    const theirs = toForm(listing, places)
    const content = contentOf(theirs, places)
    // A first save may come back under its new id before its own answer does.
    const firstSave = !now.id && !!listing?.id && content === now.sent
    if (listing?.id !== now.id && !firstSave) return start(now.epoch + 1, listing, seen)
    if (!listing || listing.version < now.version) return { ...now, seen }

    const next = { ...now, seen, id: listing.id, version: listing.version, status: listing.status }
    const known = contentOf(now.base, places)
    // Only what was already known, or what was just sent: keep what is typed.
    if (content === known || content === now.sent) return { ...next, base: theirs }
    const mine = contentOf(now.form, places)
    if (mine === known || mine === content) {
      return { ...next, form: theirs, base: theirs, conflict: null }
    }
    if (listing.version === now.version) return { ...next, version: now.version }
    // Keep the old version: saving must not quietly replace the newer copy.
    return { ...now, seen, status: listing.status, conflict: listing }
  }

  const { form, epoch } = state
  const [ui, setUi] = React.useState<Ui>(() => quiet(0))
  if (ui.epoch !== epoch) setUi(quiet(epoch))
  const patchUi = (patch: Partial<Ui>) => setUi((now) => ({ ...now, ...patch }))

  const live = React.useRef(epoch)
  React.useLayoutEffect(() => {
    live.current = epoch
  }, [epoch])
  // The epoch with a call in the air, so a replaced listing is not held up.
  const running = React.useRef(-1)
  /** A save whose answer never arrived: sent again as it was, with its key. */
  const lost = React.useRef<{ epoch: number; request: ListingSaveRequest } | null>(null)
  const statusKeys = React.useRef(new Map<string, string>())

  // A key belongs to the status it was made under: once that has moved, the
  // next press is a new request.
  React.useLayoutEffect(() => {
    statusKeys.current.clear()
  }, [state.status])

  const { data, problems } = read(form, places)
  const dirty = contentOf(form, places) !== contentOf(state.base, places)
  const known = !options.types || options.types.some((type) => type.id === data.type)
  const missing = missingFields(known ? data : { ...data, type: "" }, minPhotos)

  function edit(patch: Partial<Form> | ((form: Form) => Partial<Form>)) {
    setState((now) => ({
      ...now,
      form: { ...now.form, ...(typeof patch === "function" ? patch(now.form) : patch) },
    }))
    if (typeof patch === "function") return
    setUi((now) => {
      const errors = { ...now.errors }
      for (const key of Object.keys(patch) as FieldId[]) delete errors[key]
      // A refused field may be in another section: the message stays until it is changed.
      const failure = Object.keys(errors).length ? now.failure : ""
      return { ...now, errors, failure, notice: "" }
    })
  }

  function refused(result: { error?: string; fields?: FieldErrors; conflict?: Listing }) {
    patchUi({ busy: "", failure: result.error ?? "failed", errors: result.fields ?? {} })
    const { conflict } = result
    if (conflict) setState((now) => ({ ...now, conflict }))
    return Object.keys(result.fields ?? {})[0] as FieldId | undefined
  }

  /** Resolves to the field to go to, when one is at fault. */
  async function save(messages: Record<string, string>): Promise<FieldId | undefined> {
    if (running.current === epoch || state.conflict) return
    const wrong = Object.fromEntries(
      Object.entries(problems).map(([key, problem]) => [key, messages[problem]])
    ) as FieldErrors
    if (Object.keys(wrong).length) {
      patchUi({ errors: wrong, failure: "", notice: "" })
      return Object.keys(wrong)[0] as FieldId
    }
    let request = lost.current?.epoch === epoch ? lost.current.request : null
    // The app has since shown that it arrived.
    if (request && state.version > request.version) request = null
    if (!request) {
      if (!dirty && state.id) return
      request = {
        listing: { ...data, ...(state.id && { id: state.id }) },
        version: state.version,
        idempotencyKey: newKey(),
      }
    }
    const going = toForm({ ...request.listing, status: state.status, version: 0 }, places)
    const sent = contentOf(going, places)
    running.current = epoch
    setState((now) => ({ ...now, sent }))
    patchUi({ busy: "save", failure: "", notice: "", errors: {}, both: [] })
    let result: ListingSaveResult
    try {
      result = await options.save(request)
    } catch {
      if (live.current !== epoch) return
      lost.current = { epoch, request }
      running.current = -1
      patchUi({ busy: "", failure: "failed" })
      return
    }
    // Another listing is on screen now: this answer is not about it.
    if (live.current !== epoch) return
    running.current = -1
    lost.current = null
    if (!result.ok) return refused(result)
    const { id, version } = result
    // Only what was sent counts as saved: more may have been typed since.
    setState((now) =>
      now.version > version ? { ...now, id } : { ...now, id, version, base: going }
    )
    patchUi({ busy: "", notice: "saved" })
  }

  /** Resolves to the field the server refused, when it named one. */
  async function setStatus(action: "publish" | "unpublish"): Promise<FieldId | undefined> {
    const { id, version } = state
    if (running.current === epoch || state.conflict || !id || dirty) return
    if (action === "publish" && missing.length) return
    // One key until the server answers, whatever is refreshed in between.
    const slot = `${action}:${id}`
    const idempotencyKey = statusKeys.current.get(slot) ?? newKey()
    statusKeys.current.set(slot, idempotencyKey)
    running.current = epoch
    patchUi({ busy: action, failure: "", notice: "", errors: {} })
    let result: ListingStatusResult
    try {
      result = await options[action]({ id, version, idempotencyKey })
    } catch {
      if (live.current !== epoch) return
      running.current = -1
      patchUi({ busy: "", failure: "failed" })
      return
    }
    statusKeys.current.delete(slot)
    if (live.current !== epoch) return
    running.current = -1
    if (!result.ok) return refused(result)
    const next = result.version
    const status = action === "publish" ? "published" : "draft"
    setState((now) => (now.version > next ? now : { ...now, version: next, status }))
    patchUi({ busy: "", notice: action === "publish" ? "published" : "unpublished" })
  }

  function takeTheirs() {
    const theirs = state.conflict
    if (!theirs) return
    const next = toForm(theirs, places)
    lost.current = null
    setState({ ...state, form: next, base: next, version: theirs.version, status: theirs.status, conflict: null })
    patchUi({ failure: "", notice: "", both: [] })
  }

  function keepMine() {
    const theirs = state.conflict
    if (!theirs) return
    const next = toForm(theirs, places)
    const merged = merge(state.base, form, next)
    lost.current = null
    setState({ ...state, form: merged.form, base: next, version: theirs.version, status: theirs.status, conflict: null })
    patchUi({ failure: "", notice: "merged", both: merged.both })
  }

  return {
    ...ui,
    epoch,
    id: state.id,
    status: state.status,
    conflict: !!state.conflict,
    form,
    data,
    dirty,
    missing,
    edit,
    save,
    setStatus,
    takeTheirs,
    keepMine,
  }
}
