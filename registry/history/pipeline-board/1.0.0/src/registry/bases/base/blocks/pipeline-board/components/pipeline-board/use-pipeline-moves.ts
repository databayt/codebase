"use client"

import * as React from "react"

export type PipelineCard = {
  id: string
  stageId: string
  title: string
  subtitle?: string
  tags?: string[]
}

export type PipelineStage = {
  id: string
  name: string
  /** Ask for a reason before a card enters this stage. */
  reason?: "required" | "optional"
}

export type MoveRequest = { cardId: string; from: string; to: string; reason?: string }
export type MoveResult = { ok: true } | { ok: false; error?: string }

export type MoveFailure = { cardId: string; to: string; error?: string }

type Step = { to: string; reason?: string }
type Entry = {
  /** Moves not answered yet, oldest first. The first one is being sent. */
  waiting: Step[]
  /** The last stage the server accepted, and what the `stageId` prop said at that moment. */
  done?: { stage: string; seen: string }
}

// The app's own data wins as soon as it changes.
const settled = (card: PipelineCard, entry?: Entry) =>
  entry?.done && entry.done.seen === card.stageId ? entry.done.stage : card.stageId

/**
 * Moves shown at once and sent one at a time per card. A refused move falls back
 * to the last accepted stage, unless a newer move is already waiting.
 */
export function usePipelineMoves(
  cards: PipelineCard[],
  onMove: (move: MoveRequest) => Promise<MoveResult>,
  onMoved: (cardId: string, stageId: string) => void
) {
  const [entries, setEntries] = React.useState<ReadonlyMap<string, Entry>>(new Map())
  const [failures, setFailures] = React.useState<MoveFailure[]>([])
  const [reasons, setReasons] = React.useState<Record<string, string>>({})
  // The queue runs outside render, so it keeps its own up-to-date copies.
  const store = React.useRef(new Map<string, Entry>())
  const latest = React.useRef({ cards, onMove, onMoved })
  React.useEffect(() => {
    latest.current = { cards, onMove, onMoved }
  })

  // Once the app's data has moved on, an accepted move is history. Kept, it would
  // come back to life if the card ever returned to the stage it was moved from.
  React.useEffect(() => {
    let changed = false
    for (const card of cards) {
      const entry = store.current.get(card.id)
      if (!entry?.done || entry.done.seen === card.stageId) continue
      store.current.set(card.id, { waiting: entry.waiting })
      changed = true
    }
    if (changed) setEntries(new Map(store.current))
  }, [cards])

  function write(id: string, entry: Entry) {
    store.current.set(id, entry)
    setEntries(new Map(store.current))
  }

  async function run(id: string) {
    for (;;) {
      const entry = store.current.get(id)
      const step = entry?.waiting[0]
      if (!entry || !step) return
      const card = latest.current.cards.find((c) => c.id === id)
      if (!card) return write(id, { waiting: [] })
      const from = settled(card, entry)
      let result: MoveResult = { ok: true }
      if (from !== step.to) {
        try {
          result = await latest.current.onMove({ cardId: id, from, to: step.to, reason: step.reason })
        } catch {
          result = { ok: false }
        }
      }
      const now = store.current.get(id)!
      const waiting = now.waiting.slice(1)
      if (result.ok) {
        const seen = latest.current.cards.find((c) => c.id === id)?.stageId ?? card.stageId
        write(id, { waiting, done: { stage: step.to, seen } })
        // The reason is kept until the server has it.
        setReasons((all) => {
          const rest = { ...all }
          delete rest[`${id} ${step.to}`]
          return rest
        })
        if (!waiting.length && from !== step.to) latest.current.onMoved(id, step.to)
      } else {
        write(id, { ...now, waiting })
        const failure = { cardId: id, to: step.to, error: result.error }
        setFailures((all) => [...all.filter((f) => f.cardId !== id), failure])
      }
    }
  }

  const stageOf = (card: PipelineCard) => {
    const entry = entries.get(card.id)
    return entry?.waiting.at(-1)?.to ?? settled(card, entry)
  }

  return {
    stageOf,
    saving: (id: string) => !!entries.get(id)?.waiting.length,
    failures,
    dismiss: (cardId: string) => setFailures((all) => all.filter((f) => f.cardId !== cardId)),
    reasonFor: (cardId: string, to: string) => reasons[`${cardId} ${to}`] ?? "",
    keepReason: (cardId: string, to: string, text: string) =>
      setReasons((all) => ({ ...all, [`${cardId} ${to}`]: text })),
    move(cardId: string, to: string, reason?: string) {
      const card = latest.current.cards.find((c) => c.id === cardId)
      if (!card) return
      const entry = store.current.get(cardId) ?? { waiting: [] }
      if ((entry.waiting.at(-1)?.to ?? settled(card, entry)) === to) return
      setFailures((all) => all.filter((f) => f.cardId !== cardId))
      const idle = entry.waiting.length === 0
      write(cardId, { ...entry, waiting: [...entry.waiting, { to, reason }] })
      if (idle) void run(cardId)
    },
  }
}
