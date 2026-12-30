export type NoteVersion = { body: string; revision?: string }

export type SaveResult =
  | { ok: true; revision?: string }
  /** Send `conflict` when the note changed since `revision`; the user then chooses. */
  | { ok: false; error?: string; conflict?: NoteVersion }

export type SaveNote = (id: string, input: NoteVersion) => Promise<SaveResult>

export type NoteDoc = {
  /** What is on screen. Only the user (or their choice in a conflict) changes it. */
  draft: string
  /** What the server last accepted. */
  saved: string
  revision?: string
  status: "clean" | "waiting" | "saving" | "saved" | "failed" | "conflict"
  error?: string
  conflict?: NoteVersion
}

type Entry = {
  doc: NoteDoc
  timer?: ReturnType<typeof setTimeout>
  queue: Promise<void>
  /** The text the last queued save is for, until that save is over. */
  asked?: string
  /** Moves on every edit and save, so an older answer can be told apart. */
  stamp: number
  /** A deleted note is not saved, and not counted as unsaved. */
  held?: boolean
}

/** The autosave rules, with no React in them. One queue per note. */
export function createSaver(save: SaveNote, delay = 800) {
  const entries = new Map<string, Entry>()
  const listeners = new Set<() => void>()
  let changes = 0
  let call = save
  let wait = delay

  function update(entry: Entry, change: Partial<NoteDoc>) {
    entry.doc = { ...entry.doc, ...change }
    entry.stamp += 1
    changes += 1
    listeners.forEach((listener) => listener())
  }

  async function run(id: string, entry: Entry) {
    const { draft, saved, revision, status } = entry.doc
    if (status === "conflict" || entry.held) return
    if (draft === saved) {
      if (status !== "clean" && status !== "saved") update(entry, { status: "saved" })
      return
    }
    update(entry, { status: "saving", error: undefined })
    let result: SaveResult
    try {
      result = await call(id, { body: draft, revision })
    } catch {
      result = { ok: false }
    }
    if (result.ok) {
      update(entry, {
        saved: draft,
        revision: result.revision ?? revision,
        // Typed during the save: the pending timer sends the rest.
        status: entry.doc.draft === draft ? "saved" : "waiting",
      })
    } else if (result.conflict) {
      update(entry, { status: "conflict", conflict: result.conflict })
    } else {
      update(entry, { status: "failed", error: result.error })
    }
  }

  /** Save now, after anything already on its way for this note. */
  function flush(id: string): Promise<void> {
    const entry = entries.get(id)
    if (!entry) return Promise.resolve()
    clearTimeout(entry.timer)
    entry.timer = undefined
    // Blur and a switch both ask. A second save of the same text would retry a failure at once.
    const text = entry.doc.draft
    if (entry.asked === text) return entry.queue
    entry.asked = text
    entry.queue = entry.queue
      .then(() => run(id, entry))
      .then(() => {
        if (entry.asked === text) entry.asked = undefined
      })
    return entry.queue
  }

  const unsaved = (doc: NoteDoc) => doc.draft !== doc.saved || doc.status === "saving"

  return {
    configure(next: SaveNote, nextDelay: number) {
      call = next
      wait = nextDelay
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    changes: () => changes,
    doc: (id: string) => entries.get(id)?.doc,
    /** Read before loading a note, and hand back to `adopt` with the answer. */
    stamp: (id: string) => entries.get(id)?.stamp,
    /** Take the server's text, unless anything happened here since `stamp`. */
    adopt(id: string, version: NoteVersion, stamp: number | undefined) {
      const entry = entries.get(id)
      const doc: NoteDoc = {
        draft: version.body,
        saved: version.body,
        revision: version.revision,
        status: "clean",
      }
      if (!entry) {
        const fresh: Entry = { doc, queue: Promise.resolve(), stamp: 0 }
        entries.set(id, fresh)
        update(fresh, {})
      } else if (entry.stamp === stamp && !unsaved(entry.doc)) {
        update(entry, { ...doc, error: undefined, conflict: undefined })
      }
    },
    edit(id: string, draft: string) {
      const entry = entries.get(id)
      if (!entry) return
      clearTimeout(entry.timer)
      const status = entry.doc.status
      update(entry, {
        draft,
        status: status === "conflict" || status === "saving" ? status : "waiting",
      })
      if (status !== "conflict") entry.timer = setTimeout(() => void flush(id), wait)
    },
    flush,
    hold(id: string, held: boolean) {
      const entry = entries.get(id)
      if (entry) entry.held = held
    },
    keepMine(id: string) {
      const entry = entries.get(id)
      const theirs = entry?.doc.conflict
      if (!entry || !theirs) return
      update(entry, {
        saved: theirs.body,
        revision: theirs.revision,
        conflict: undefined,
        status: "waiting",
      })
      void flush(id)
    },
    takeTheirs(id: string) {
      const entry = entries.get(id)
      const theirs = entry?.doc.conflict
      if (!entry || !theirs) return
      update(entry, {
        draft: theirs.body,
        saved: theirs.body,
        revision: theirs.revision,
        conflict: undefined,
        status: "clean",
      })
    },
    flushAll: () => entries.forEach((_, id) => void flush(id)),
    hasUnsaved: () => [...entries.values()].some((entry) => !entry.held && unsaved(entry.doc)),
  }
}

/** The first line with text on it names the note; the next one previews it. */
export function summarize(body: string) {
  const lines = body
    .slice(0, 2000)
    .split("\n")
    .map((line) => line.replace(/^#+\s*/, "").trim())
    .filter(Boolean)
  return { title: (lines[0] ?? "").slice(0, 120), preview: (lines[1] ?? "").slice(0, 160) }
}
