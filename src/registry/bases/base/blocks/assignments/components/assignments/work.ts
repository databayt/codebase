import {
  fileProblem,
  isPast,
  newKey,
  readStored,
  writeStored,
  type AssignmentTask,
  type DraftRequest,
  type DraftResult,
  type Submission,
  type SubmitRequest,
  type SubmitResult,
  type UploadRequest,
  type UploadResult,
  type WorkFile,
} from "./logic"

export type WorkOptions = {
  task: AssignmentTask
  submission?: Submission | null
  now: string
  timeZone: string
  onUpload: (request: UploadRequest) => Promise<UploadResult>
  onSaveDraft: (request: DraftRequest) => Promise<DraftResult>
  onSubmit: (request: SubmitRequest) => Promise<SubmitResult>
  storageKey?: string
}

export type Upload = {
  key: string
  file: File
  progress: number
  failed: boolean
  error?: string
  abort: AbortController
}
export type Refusal = "tooMany" | "tooBig" | "emptyFile" | "wrongType"

export type WorkState = {
  text: string
  files: WorkFile[]
  uploads: Upload[]
  refused: { name: string; why: Refusal }[]
  /** What the server holds, as far as known. */
  server: Submission | null
  dirty: boolean
  /** The device could not keep what is unsaved. */
  unstored: boolean
  save: "idle" | "saving" | "saved" | "failed"
  conflict: Submission | null
  sending: boolean
  problem: "uploads" | "nothing" | "closed" | "failed" | null
  error?: string
  /** Changing work that was already handed in. */
  editing: boolean
}

const contentOf = (text: string, ids: string[]) => JSON.stringify([text, ids])
const idsOf = (files: WorkFile[]) => files.map((f) => f.id)

/** One person's work on one assignment. It lives outside React so late answers are not lost. */
export function createWork(first: WorkOptions) {
  const name = `${first.storageKey ?? "assignment"}:${first.task.id}`
  let options = first
  let state: WorkState = {
    text: first.submission?.text ?? "",
    files: first.submission?.files ?? [],
    uploads: [],
    refused: [],
    server: first.submission ?? null,
    dirty: false,
    unstored: false,
    save: "idle",
    conflict: null,
    sending: false,
    problem: null,
    editing: false,
  }
  const initial = state
  const past = new Set<string>()
  /** Content sent from here, to know it when the app passes it back. */
  const sent = new Set<string>()
  const listeners = new Set<() => void>()
  let attempt: { key: string; content: string } | null = null
  let saving: Promise<void> | null = null
  /** Grows with each hand-in: a draft answer from before it is history. */
  let round = 0
  let timer = 0
  let alive = true

  function commit(change: Partial<WorkState>) {
    state = { ...state, ...change }
    const kept = writeStored(
      name,
      state.dirty || attempt
        ? { v: 1, text: state.text, files: state.files, version: state.server?.version ?? null, attempt }
        : null
    )
    state.unstored = !kept && state.dirty
    listeners.forEach((listener) => listener())
  }

  function moveTo(server: Submission) {
    if (state.server && state.server.version !== server.version) past.add(state.server.version)
    return server
  }

  function edit(change: Pick<Partial<WorkState>, "text" | "files">) {
    if (state.sending) return
    commit({ ...change, dirty: true, problem: null, save: state.save === "saved" ? "idle" : state.save })
    window.clearTimeout(timer)
    timer = window.setTimeout(() => void flush(), 1200)
  }

  async function run() {
    let own = 0
    const mine = round
    while (state.dirty && !state.conflict && !state.sending) {
      const request: DraftRequest = {
        assignmentId: options.task.id,
        text: state.text,
        fileIds: idsOf(state.files),
        version: state.server?.version ?? null,
      }
      const content = contentOf(request.text, request.fileIds)
      const files = state.files
      sent.add(content)
      commit({ save: "saving", error: undefined })
      let result: DraftResult
      try {
        result = await options.onSaveDraft(request)
      } catch {
        result = { ok: false }
      }
      if (mine !== round) return
      if (!result.ok) {
        const { current } = result
        // Our own earlier draft, whose answer was lost: go on from there.
        if (current && sent.has(contentOf(current.text, idsOf(current.files))) && own++ < 2) {
          commit({ server: moveTo(current) })
          continue
        }
        commit({ save: "failed", error: result.error, conflict: current ?? state.conflict })
        break
      }
      const same = contentOf(state.text, idsOf(state.files)) === content
      const server = { ...state.server, version: result.version, text: request.text, files }
      commit({ server: moveTo(server), dirty: !same, save: same ? "saved" : "saving" })
    }
    saving = null
  }

  /** Save what is unsaved now, including what failed before. */
  function flush() {
    window.clearTimeout(timer)
    if (!saving && state.dirty && !state.conflict && !state.sending) saving = run()
  }

  function start(upload: Upload) {
    const change = (next: Partial<Upload>) =>
      commit({ uploads: state.uploads.map((u) => (u.key === upload.key ? { ...u, ...next } : u)) })
    const held = () => state.uploads.some((u) => u.key === upload.key && u.abort === upload.abort)
    void Promise.resolve()
      .then(() =>
        options.onUpload({
          assignmentId: options.task.id,
          file: upload.file,
          signal: upload.abort.signal,
          onProgress: (fraction) => held() && change({ progress: Math.min(1, Math.max(0, fraction)) }),
        })
      )
      .catch((): UploadResult => ({ ok: false }))
      .then((result) => {
        // Removed while on the way: the answer is for nothing.
        if (!held()) return
        if (!result.ok) return change({ failed: true, error: result.error })
        commit({ uploads: state.uploads.filter((u) => u.key !== upload.key) })
        edit({ files: [...state.files, result.file] })
      })
  }

  /** The app's copy. It wins unless there are unsaved changes, and then the person chooses. */
  function adopt(theirs: Submission | null) {
    if (!theirs || past.has(theirs.version)) return
    if (theirs.version === state.server?.version) {
      if (JSON.stringify(theirs) !== JSON.stringify(state.server)) commit({ server: theirs })
      return
    }
    const content = contentOf(theirs.text, idsOf(theirs.files))
    const server = moveTo(theirs)
    if (!state.dirty) commit({ server, text: theirs.text, files: theirs.files, conflict: null })
    else if (content === contentOf(state.text, idsOf(state.files))) commit({ server, dirty: false, conflict: null })
    else if (sent.has(content)) commit({ server })
    else commit({ conflict: theirs })
  }

  const closed = () => isPast(options.now, options.task.dueAt) && !options.task.allowLate

  /** Null when it can be sent; the reason is also kept for the screen. */
  function check() {
    const problem = closed()
      ? "closed"
      : state.uploads.length
        ? "uploads"
        : !state.text.trim() && !state.files.length
          ? "nothing"
          : null
    commit({ problem, error: undefined })
    return !problem && !state.conflict
  }

  async function submit() {
    if (state.sending || !check()) return false
    window.clearTimeout(timer)
    commit({ sending: true })
    // A save on the way settles first, so the version sent is the newest.
    if (saving) await Promise.race([saving, new Promise((done) => setTimeout(done, 5000))])
    // That save may have found somebody else's version: the person chooses first.
    if (state.conflict) {
      commit({ sending: false })
      return false
    }
    const content = contentOf(state.text, idsOf(state.files))
    if (attempt?.content !== content) attempt = { key: newKey(), content }
    sent.add(content)
    commit({})
    let result: SubmitResult
    try {
      result = await options.onSubmit({
        assignmentId: options.task.id,
        text: state.text,
        fileIds: idsOf(state.files),
        version: state.server?.version ?? null,
        idempotencyKey: attempt.key,
      })
    } catch {
      result = { ok: false }
    }
    if (!result.ok) {
      commit({ sending: false, problem: "failed", error: result.error })
      // Not after leaving: a draft save could race the next copy of this form.
      if (alive) flush()
      return false
    }
    attempt = null
    round++
    saving = null
    const { version, submittedAt, late } = result
    const server = { ...state.server, version, submittedAt, late, text: state.text, files: state.files }
    commit({ server: moveTo(server), sending: false, dirty: false, editing: false, save: "idle", conflict: null })
    return true
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    snapshot: () => state,
    initial: () => initial,
    use(next: WorkOptions) {
      options = next
    },
    adopt,
    enter() {
      alive = true
      const saved = readStored(name) as
        | { v: 1; text: string; files: WorkFile[]; version: string | null; attempt: typeof attempt }
        | null
      if (state.dirty || saved?.v !== 1 || typeof saved.text !== "string" || !Array.isArray(saved.files)) return
      if (!saved.files.every((f) => typeof f?.id === "string" && typeof f.name === "string")) return
      attempt = saved.attempt ?? null
      const content = contentOf(saved.text, idsOf(saved.files))
      const server = state.server
      // Already what the server holds: nothing is unsaved.
      if (server && content === contentOf(server.text, idsOf(server.files))) return
      const moved = !!server && server.version !== saved.version
      commit({ text: saved.text, files: saved.files, dirty: true, editing: true, conflict: moved ? server : null })
    },
    leave() {
      alive = false
      // Strict mode enters again at once; only a real exit is still gone a moment later.
      queueMicrotask(() => {
        if (!alive) flush()
      })
    },
    flush,
    saveNow() {
      if (state.dirty) flush()
      else commit({ save: "saved" })
    },
    type: (text: string) => edit({ text }),
    add(list: File[]) {
      if (state.sending) return
      const refused: WorkState["refused"] = []
      const added: Upload[] = []
      for (const file of list) {
        const why = fileProblem(file, options.task, state.files.length + state.uploads.length + added.length)
        if (why) refused.push({ name: file.name, why })
        else added.push({ key: newKey(), file, progress: 0, failed: false, abort: new AbortController() })
      }
      commit({ uploads: [...state.uploads, ...added], refused, problem: null })
      added.forEach(start)
    },
    retryUpload(key: string) {
      const old = state.uploads.find((u) => u.key === key)
      if (!old?.failed) return
      const next = { ...old, failed: false, error: undefined, progress: 0, abort: new AbortController() }
      commit({ uploads: state.uploads.map((u) => (u === old ? next : u)) })
      start(next)
    },
    cancelUpload(key: string) {
      state.uploads.find((u) => u.key === key)?.abort.abort()
      commit({ uploads: state.uploads.filter((u) => u.key !== key), problem: null })
    },
    removeFile: (id: string) => edit({ files: state.files.filter((f) => f.id !== id) }),
    keepMine() {
      if (!state.conflict) return
      commit({ server: moveTo(state.conflict), conflict: null, dirty: true })
      flush()
    },
    useTheirs() {
      const theirs = state.conflict
      if (!theirs) return
      window.clearTimeout(timer)
      attempt = null
      commit({ server: moveTo(theirs), text: theirs.text, files: theirs.files, conflict: null, dirty: false, save: "idle" })
    },
    again: () => commit({ editing: true, problem: null }),
    check,
    submit,
  }
}
