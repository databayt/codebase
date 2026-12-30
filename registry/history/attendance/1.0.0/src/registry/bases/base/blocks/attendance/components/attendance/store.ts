import {
  badMinutes,
  parseMinutes,
  same,
  STATUSES,
  toMark,
  type AttendanceChange,
  type AttendanceConflict,
  type AttendanceMark,
  type AttendancePerson,
  type AttendanceRecord,
  type AttendanceSaveRequest,
  type AttendanceSaveResult,
  type AttendanceStatus,
  type Draft,
} from "./logic"

export type SheetOptions = {
  groupId: string
  day: string
  session?: string
  people: AttendancePerson[]
  records: AttendanceRecord[]
  version: string
  onSave: (request: AttendanceSaveRequest) => Promise<AttendanceSaveResult>
  storageKey?: string
}

/** `unknown`: no answer came, so it may have been recorded already. */
type Pending = { request: AttendanceSaveRequest; unknown: boolean }

export type SheetNote =
  | { type: "saved" }
  | { type: "failed"; error?: string }
  | { type: "nothing" }
  | { type: "conflicts" }
  | { type: "allMarked" }

export type SheetState = {
  server: Record<string, AttendanceMark | undefined>
  drafts: Record<string, Draft | undefined>
  pending: Pending | null
  version: string
  saving: boolean
  note: SheetNote | null
  unstored: boolean
}

// randomUUID is missing on plain http.
const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

const toServer = (records: AttendanceRecord[]) =>
  Object.fromEntries(records.map(({ personId, ...mark }) => [personId, mark as AttendanceMark]))

const isStatus = (value: unknown): value is AttendanceStatus => STATUSES.includes(value as AttendanceStatus)
const isMark = (value: unknown): value is AttendanceMark | null =>
  value === null || (typeof value === "object" && isStatus((value as AttendanceMark).status))

/** One group on one day. It lives outside React so a late answer still finds its own sheet. */
export function createSheet(first: SheetOptions) {
  const name = `${first.storageKey ?? "attendance"}:${JSON.stringify([first.groupId, first.day, first.session ?? ""])}`
  let options = first
  let state: SheetState = {
    server: toServer(first.records),
    drafts: {},
    pending: null,
    version: first.version,
    saving: false,
    note: null,
    unstored: false,
  }
  const initial = state
  /** Versions already left behind: app data carrying one is an older copy. */
  const past = new Set<string>()
  const listeners = new Set<() => void>()
  let alive = true

  const exists = (id: string) => options.people.some((person) => person.id === id)
  const theirs = (id: string) => state.server[id] ?? null

  function stored(): Pick<SheetState, "drafts" | "pending"> {
    const drafts: SheetState["drafts"] = {}
    let pending: Pending | null = null
    try {
      const saved = JSON.parse(window.localStorage.getItem(name) ?? "null")
      if (saved?.v !== 1) return { drafts, pending }
      for (const [id, d] of Object.entries(saved.drafts ?? {}) as [string, Draft][]) {
        if (exists(id) && isStatus(d?.status) && isMark(d.base) && typeof d.reason === "string" && typeof d.minutes === "string") {
          drafts[id] = d
        }
      }
      const request = saved.pending?.request as AttendanceSaveRequest | undefined
      if (
        typeof request?.idempotencyKey === "string" &&
        typeof request.version === "string" &&
        request.marks?.every((m) => exists(m.personId) && isStatus(m.status))
      ) {
        pending = { request, unknown: true }
      }
    } catch {
      // Unreadable or blocked storage is the same as none.
    }
    return { drafts, pending }
  }

  function commit(change: Partial<SheetState>) {
    state = { ...state, ...change }
    try {
      if (!state.pending && !Object.keys(state.drafts).length) window.localStorage.removeItem(name)
      else window.localStorage.setItem(name, JSON.stringify({ v: 1, drafts: state.drafts, pending: state.pending }))
      state.unstored = false
    } catch {
      state.unstored = true
    }
    listeners.forEach((listener) => listener())
  }

  const inPending = (id: string) => !!state.pending?.request.marks.some((m) => m.personId === id)
  const dirty = (id: string) => {
    const draft = state.drafts[id]
    return !!draft && (!same(theirs(id), toMark(draft)) || badMinutes(draft))
  }
  const conflicted = (id: string) => {
    const draft = state.drafts[id]
    return !!draft && !inPending(id) && !same(theirs(id), draft.base) && !same(theirs(id), toMark(draft))
  }

  /** A failure stays on screen, with its retry, until a call is answered. */
  const quiet = () => (state.note?.type === "failed" ? state.note : null)

  function put(id: string, change: Partial<Draft> | null) {
    const drafts = { ...state.drafts }
    if (change === null) delete drafts[id]
    else {
      const old = drafts[id] ?? {
        status: theirs(id)?.status ?? "present",
        reason: theirs(id)?.reason ?? "",
        minutes: theirs(id)?.minutes?.toString() ?? "",
        base: theirs(id),
      }
      const next = { ...old, ...change }
      // Back to what is saved: nothing to keep, unless a call may still change what is saved.
      if (same(toMark(next), theirs(id)) && !badMinutes(next) && !inPending(id)) delete drafts[id]
      else drafts[id] = next
    }
    commit({ drafts, note: quiet() })
  }

  function settle(request: AttendanceSaveRequest, version: string | undefined, conflicts: AttendanceConflict[] = [], ok: boolean) {
    const server = { ...state.server }
    const drafts = { ...state.drafts }
    const refused = new Map(conflicts.map((c) => [c.personId, c.theirs]))
    for (const { personId, status, reason, minutes } of request.marks) {
      if (refused.has(personId) || !ok) continue
      const mark = { status, ...(reason && { reason }), ...(minutes !== undefined && { minutes }) }
      server[personId] = mark
      const draft = drafts[personId]
      if (draft && same(toMark(draft), mark) && !badMinutes(draft)) delete drafts[personId]
      else if (draft) drafts[personId] = { ...draft, base: mark }
    }
    for (const [id, mark] of refused) server[id] = mark ?? undefined
    if (version && version !== state.version) past.add(state.version)
    return { server, drafts, version: version ?? state.version }
  }

  async function send(request: AttendanceSaveRequest) {
    commit({ saving: true, note: null, pending: { request, unknown: true } })
    let result: AttendanceSaveResult | null = null
    try {
      result = await options.onSave(request)
    } catch {
      result = null
    }
    // After leaving, another copy of this sheet may have written: start from what is stored.
    if (!alive) {
      state = { ...state, ...stored() }
      if (state.pending && state.pending.request.idempotencyKey !== request.idempotencyKey) return
    }
    if (result?.ok || result?.conflicts?.length) {
      const next = settle(request, result.version, result.conflicts, result.ok)
      const note: SheetNote = result.conflicts?.length ? { type: "conflicts" } : { type: "saved" }
      commit({ ...next, pending: null, saving: false, note })
    } else {
      commit({
        pending: { request, unknown: !result },
        saving: false,
        note: { type: "failed", error: result?.error },
      })
    }
  }

  const content = (list: AttendanceChange[]) => JSON.stringify(list.map((m) => [m.personId, m.status, m.reason, m.minutes]))
  const unsent = (ids: string[]) =>
    ids.map((id): AttendanceChange => {
      const draft = state.drafts[id]!
      return { personId: id, ...toMark(draft), was: draft.base }
    })
  const readyIds = () => options.people.map((p) => p.id).filter((id) => dirty(id) && !conflicted(id))

  /** Returns the person to bring the reader to when something stops the save. */
  function save(): string | null {
    if (state.saving) return null
    const ids = options.people.map((p) => p.id)
    const ready = readyIds()
    const wrong = ready.find((id) => badMinutes(state.drafts[id]!))
    const marks = unsent(ready)
    const old = state.pending
    if (old) {
      // Unanswered, or unchanged: the very same request, so the key means the same thing.
      if (old.unknown || content(old.request.marks) === content(marks)) {
        void send(old.request)
        return null
      }
    }
    if (wrong) return wrong
    if (!marks.length) {
      const clash = ids.find(conflicted)
      commit({ pending: null, note: { type: clash ? "conflicts" : "nothing" } })
      return clash ?? null
    }
    const { groupId, day, session } = options
    void send({ groupId, day, session, version: state.version, marks, idempotencyKey: newKey() })
    return null
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    snapshot: () => state,
    initial: () => initial,
    use(next: SheetOptions) {
      options = next
    },
    /** App data under a version never left behind is the truth about what is saved. */
    adopt(records: AttendanceRecord[], version: string) {
      if (past.has(version)) return
      const server = toServer(records)
      if (version === state.version && JSON.stringify(server) === JSON.stringify(state.server)) return
      if (version !== state.version) past.add(state.version)
      state = { ...state, server, version }
      const drafts = { ...state.drafts }
      for (const id of Object.keys(drafts)) {
        if (!dirty(id) && !inPending(id)) delete drafts[id]
      }
      commit({ drafts })
    },
    enter() {
      alive = true
      const saved = stored()
      if (!state.pending && !Object.keys(state.drafts).length && (saved.pending || Object.keys(saved.drafts).length)) {
        commit({ ...saved, note: saved.pending ? { type: "failed" } : null })
      }
    },
    /** A save that failed goes again; marks never sent wait in storage. */
    flush() {
      const { pending } = state
      if (!pending || state.saving) return
      // Refused for certain and corrected since: the old marks must not be recorded now.
      if (!pending.unknown && content(pending.request.marks) !== content(unsent(readyIds()))) return
      void send(pending.request)
    },
    leave() {
      alive = false
      // Strict mode enters again at once; only a real exit is still gone a moment later.
      queueMicrotask(() => {
        if (!alive) this.flush()
      })
    },
    dirty,
    conflicted,
    put,
    save,
    markRest(status: AttendanceStatus) {
      const open = options.people.filter((p) => !state.drafts[p.id] && !state.server[p.id])
      if (!open.length) return commit({ note: quiet() ?? { type: "allMarked" } })
      const drafts = { ...state.drafts }
      for (const { id } of open) drafts[id] = { status, reason: "", minutes: "", base: null }
      commit({ drafts, note: quiet() })
    },
    keepMine(id: string) {
      put(id, { base: theirs(id) })
    },
    minutesProblem: (id: string) => {
      const draft = state.drafts[id]
      return !!draft && draft.status === "late" && draft.minutes.trim() !== "" && parseMinutes(draft.minutes) === null
    },
  }
}
