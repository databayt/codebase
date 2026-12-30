"use client"

import * as React from "react"

export type ChatMessage = {
  id: string
  role: "user" | "assistant"
  content: string
  status?: "stopped" | "failed"
}

export type SendChat = (
  messages: Pick<ChatMessage, "role" | "content">[],
  options: { signal: AbortSignal }
) => AsyncIterable<string> | Promise<AsyncIterable<string>>

export type UseChatOptions = {
  send: SendChat
  initialMessages?: ChatMessage[]
  /** Called when a message is sent and when an answer ends, not for every chunk. */
  onMessagesChange?: (messages: ChatMessage[]) => void
  /** Called once for each answer that arrives whole. */
  onAnswer?: (text: string) => void
}

/** How often the screen catches up with a fast stream. */
const FRAME_MS = 50

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

// Rejects as soon as the signal fires, even when the source never looks at it.
function until<T>(value: T | PromiseLike<T>, signal: AbortSignal) {
  return new Promise<T>((resolve, reject) => {
    const stop = () => reject(new Error("aborted"))
    if (signal.aborted) return stop()
    signal.addEventListener("abort", stop, { once: true })
    Promise.resolve(value)
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", stop))
  })
}

export function useChat({ send, initialMessages, onMessagesChange, onAnswer }: UseChatOptions) {
  const [messages, setMessages] = React.useState<ChatMessage[]>(initialMessages ?? [])
  const [busy, setBusy] = React.useState(false)
  const list = React.useRef(messages)
  // The one answer allowed to write. Null when nothing is running.
  const run = React.useRef<AbortController | null>(null)

  // An answer outlives the render that asked for it, so it calls the newest callbacks.
  const latest = React.useRef({ onMessagesChange, onAnswer })
  React.useEffect(() => {
    latest.current = { onMessagesChange, onAnswer }
  })

  React.useEffect(
    () => () => {
      const running = run.current
      run.current = null
      running?.abort()
    },
    []
  )

  function show(next: ChatMessage[]) {
    list.current = next
    setMessages(next)
  }

  function commit(next: ChatMessage[]) {
    show(next)
    latest.current.onMessagesChange?.(next)
  }

  async function answer(history: ChatMessage[]) {
    const controller = new AbortController()
    const { signal } = controller
    run.current = controller
    setBusy(true)
    const reply: ChatMessage = { id: newId(), role: "assistant", content: "" }
    commit(history)
    show([...history, reply])

    let text = ""
    let failed = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let chunks: AsyncIterator<string> | undefined
    try {
      const payload = history
        .filter((m) => m.content && m.status !== "failed")
        .map(({ role, content }) => ({ role, content }))
      const source = await until(send(payload, { signal }), signal)
      chunks = source[Symbol.asyncIterator]()
      for (;;) {
        const next = await until(chunks.next(), signal)
        if (next.done) break
        text += next.value
        timer ??= setTimeout(() => {
          timer = undefined
          if (run.current === controller) show([...history, { ...reply, content: text }])
        }, FRAME_MS)
      }
      failed = !text.trim()
    } catch {
      failed = true
    }
    clearTimeout(timer)
    if (signal.aborted || failed) {
      // Lets the source close its connection; it may also ignore this.
      void Promise.resolve(chunks?.return?.()).catch(() => {})
    }
    // A new chat or an unmount has taken over.
    if (run.current !== controller) return
    run.current = null
    setBusy(false)
    const status = signal.aborted ? "stopped" : failed ? "failed" : undefined
    commit([...history, { ...reply, content: text, status }])
    if (!status) latest.current.onAnswer?.(text)
  }

  return {
    messages,
    busy,
    /** False when there is nothing to send or an answer is still running. */
    submit(text: string) {
      if (run.current || !text.trim()) return false
      void answer([...list.current, { id: newId(), role: "user", content: text.trim() }])
      return true
    },
    stop: () => run.current?.abort(),
    /** Asks again for the answer to the last question. */
    retry() {
      if (run.current) return
      let end = list.current.length
      while (end && list.current[end - 1].role === "assistant") end--
      if (end) void answer(list.current.slice(0, end))
    },
    reset() {
      const running = run.current
      run.current = null
      running?.abort()
      setBusy(false)
      commit([])
    },
  }
}
