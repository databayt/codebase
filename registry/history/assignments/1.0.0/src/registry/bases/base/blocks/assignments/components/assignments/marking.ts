import {
  newKey,
  parseScore,
  readStored,
  writeStored,
  type AssignmentTask,
  type Returned,
  type ReturnItem,
  type ReturnRequest,
  type ReturnResult,
  type Submission,
} from "./logic"

export type PersonSubmission = Submission & { personId: string }

export type MarkingOptions = {
  task: AssignmentTask
  people: { id: string; name: string }[]
  submissions: PersonSubmission[]
  now: string
  timeZone: string
  onReturn: (request: ReturnRequest) => Promise<ReturnResult>
  storageKey?: string
}

/** A mark as typed, and the version of the work it was typed against. */
export type MarkDraft = { score: string; comment: string; rubric: Record<string, string>; version: string }
export type ReturnState = { state: "sending" | "failed" | "done"; error?: string; why?: "noMark" | "newWork" }

export type MarkingState = {
  drafts: Record<string, MarkDraft | undefined>
  results: Record<string, ReturnState | undefined>
  /** Returned from here, shown while the app still passes the same version. */
  returned: Record<string, { version: string; value: Returned } | undefined>
  /** The device could not keep the drafts. */
  unstored: boolean
}

export function createMarking(first: MarkingOptions) {
  const name = `${first.storageKey ?? "marking"}:${first.task.id}`
  let options = first
  let state: MarkingState = { drafts: {}, results: {}, returned: {}, unstored: false }
  const initial = state
  const listeners = new Set<() => void>()
  /** The same batch sent again keeps its key, until one of its people is answered for. */
  const keys = new Map<string, { key: string; people: string[] }>()

  function commit(change: Partial<MarkingState>) {
    state = { ...state, ...change }
    const some = Object.keys(state.drafts).length > 0
    state.unstored = !writeStored(name, some ? { v: 1, drafts: state.drafts } : null) && some
    listeners.forEach((listener) => listener())
  }

  const workOf = (id: string) => options.submissions.find((s) => s.personId === id && s.submittedAt)

  const returnedOf = (id: string) => {
    const work = workOf(id)
    const mine = state.returned[id]
    return mine && mine.version === work?.version ? mine.value : work?.returned
  }

  function blank(id: string): MarkDraft {
    const old = returnedOf(id)
    return {
      score: old?.score.toString() ?? "",
      comment: old?.comment ?? "",
      rubric: Object.fromEntries(Object.entries(old?.rubric ?? {}).map(([key, value]) => [key, String(value)])),
      version: workOf(id)?.version ?? "",
    }
  }

  /** The finished mark, or null while something is missing or out of range. */
  function markOf(draft: MarkDraft): Pick<ReturnItem, "score" | "rubric" | "comment"> | null {
    const comment = draft.comment.trim()
    const { rubric, maxScore } = options.task
    if (!rubric?.length) {
      const score = parseScore(draft.score, maxScore)
      return score === null ? null : { score, comment }
    }
    const parts: Record<string, number> = {}
    let total = 0
    for (const criterion of rubric) {
      const points = parseScore(draft.rubric[criterion.id] ?? "", criterion.max)
      if (points === null) return null
      parts[criterion.id] = points
      total += Math.round(points * 100)
    }
    return { score: total / 100, rubric: parts, comment }
  }

  function write(id: string, change: Partial<MarkDraft>) {
    const draft = { ...(state.drafts[id] ?? blank(id)), ...change }
    const results = { ...state.results }
    if (results[id]?.state !== "sending") delete results[id]
    commit({ drafts: { ...state.drafts, [id]: draft }, results })
  }

  /** Returns the ids that did not go, each with its reason on screen. */
  async function send(ids: string[]) {
    const results = { ...state.results }
    const returns: ReturnItem[] = []
    const drafts = new Map<string, string>()
    const stopped: string[] = []
    for (const id of ids) {
      if (results[id]?.state === "sending") continue
      const work = workOf(id)
      const draft = state.drafts[id] ?? blank(id)
      const mark = markOf(draft)
      if (!work || !mark || draft.version !== work.version) {
        results[id] = { state: "failed", why: !work || !mark ? "noMark" : "newWork" }
        stopped.push(id)
        continue
      }
      returns.push({ personId: id, version: work.version, ...mark })
      drafts.set(id, JSON.stringify(state.drafts[id] ?? null))
      results[id] = { state: "sending" }
    }
    commit({ results })
    if (!returns.length) return stopped

    const batch = JSON.stringify(returns)
    const idempotencyKey = keys.get(batch)?.key ?? newKey()
    keys.set(batch, { key: idempotencyKey, people: returns.map((r) => r.personId) })
    let answer: ReturnResult
    try {
      answer = await options.onReturn({ assignmentId: options.task.id, returns, idempotencyKey })
    } catch {
      answer = { ok: false }
    }

    const after = { results: { ...state.results }, drafts: { ...state.drafts }, returned: { ...state.returned } }
    for (const { personId, version, score, comment, rubric } of returns) {
      const one = answer.ok ? answer.results.find((r) => r.personId === personId) : answer
      if (one?.ok) {
        after.results[personId] = { state: "done" }
        // `now` may be older than the work, when the page has been open for a while.
        const handed = workOf(personId)?.submittedAt ?? options.now
        const returnedAt = Date.parse(handed) > Date.parse(options.now) ? handed : options.now
        after.returned[personId] = { version, value: { score, comment, rubric, returnedAt } }
        // Typed again while it was on the way: keep that.
        if (JSON.stringify(after.drafts[personId] ?? null) === drafts.get(personId)) delete after.drafts[personId]
      } else {
        after.results[personId] = { state: "failed", error: one && "error" in one ? one.error : undefined }
        stopped.push(personId)
      }
    }
    if (answer.ok) {
      const done = new Set(returns.map((r) => r.personId))
      for (const [old, { people }] of keys) if (people.some((id) => done.has(id))) keys.delete(old)
    }
    commit(after)
    return stopped
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    snapshot: () => state,
    initial: () => initial,
    use(next: MarkingOptions) {
      options = next
    },
    enter() {
      const saved = readStored(name) as { v: 1; drafts: Record<string, MarkDraft> } | null
      if (saved?.v !== 1 || !saved.drafts) return
      const drafts = Object.fromEntries(
        Object.entries(saved.drafts).filter(
          ([id, d]) =>
            workOf(id) && typeof d?.score === "string" && typeof d.comment === "string" && d.rubric && Object.values(d.rubric).every((v) => typeof v === "string") && typeof d.version === "string"
        )
      )
      commit({ drafts: { ...drafts, ...state.drafts } })
    },
    workOf,
    returnedOf,
    draftOf: (id: string) => state.drafts[id] ?? blank(id),
    markOf,
    write,
    send,
  }
}
