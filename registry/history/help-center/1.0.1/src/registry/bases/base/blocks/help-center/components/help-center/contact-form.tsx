"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { ArticleList } from "./article-list"
import type { HelpStrings } from "./dictionary"
import { EMAIL, settle, suggestArticles } from "./logic"
import type { Article, ContactMessage, ContactTopic, Result } from "./types"
import { useKeepFocus } from "./use-keep-focus"

type Fields = { topic: string; message: string; email: string }
type Errors = Partial<Record<keyof Fields, string>>

const EMPTY: Fields = { topic: "", message: "", email: "" }

/** Lives above the views, so reading a suggestion keeps what was typed. */
export function useContact(t: HelpStrings, send?: (message: ContactMessage) => Promise<Result>) {
  const [fields, setFields] = React.useState<Fields>(EMPTY)
  const [errors, setErrors] = React.useState<Errors>({})
  const [state, setState] = React.useState<"editing" | "busy" | "sent">("editing")
  const [failure, setFailure] = React.useState<string | null>(null)
  const held = React.useRef<{ key: string; body: string } | null>(null)
  const busy = React.useRef(false)

  function set(name: keyof Fields, value: string) {
    setFields((f) => ({ ...f, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }

  /** The first field with a problem, or null once the message is on its way. */
  async function submit(): Promise<keyof Fields | null> {
    if (!send || busy.current) return null
    const topic = fields.topic
    const message = fields.message.trim()
    const email = fields.email.trim()
    const found: Errors = {}
    if (!topic) found.topic = t.needTopic
    if (message.length < 10) found.message = t.needMessage
    if (email && !EMAIL.test(email)) found.email = t.badEmail
    setErrors(found)
    const first = (["topic", "message", "email"] as const).find((name) => found[name])
    if (first) return first

    const body = JSON.stringify([topic, message, email])
    // The same message keeps its key, so a retry creates one ticket.
    if (held.current?.body !== body) {
      held.current = { body, key: `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}` }
    }
    busy.current = true
    setState("busy")
    setFailure(null)
    const result = await settle(() =>
      send({ key: held.current!.key, topic, message, email: email || undefined })
    )
    busy.current = false
    if (!result.ok) {
      setState("editing")
      setFailure(result.error ?? t.sendFailed)
      return null
    }
    held.current = null
    setFields(EMPTY)
    setState("sent")
    return null
  }

  return { fields, errors, state, failure, set, submit, again: () => setState("editing") }
}

export function ContactForm({
  t,
  form,
  topics,
  articles,
  onOpen,
}: {
  t: HelpStrings
  form: ReturnType<typeof useContact>
  topics: ContactTopic[]
  articles: Article[]
  onOpen: (id: string) => void
}) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const { fields, errors, state } = form
  const busy = state === "busy"
  useKeepFocus(busy)
  const topic = topics.find((x) => x.id === fields.topic)?.label ?? ""
  const suggested = fields.topic || fields.message ? suggestArticles(articles, `${topic} ${fields.message}`) : []

  // Focus follows the switch between the form and the thank-you, never page load.
  const was = React.useRef(state)
  React.useEffect(() => {
    const before = was.current
    was.current = state
    if (state === "sent" && before !== "sent") root.current?.focus()
    if (before === "sent" && state !== "sent") root.current?.querySelector<HTMLElement>("select")?.focus()
  }, [state])

  const describe = (name: keyof Fields) => ({
    id: `${id}-${name}`,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  })
  const error = (name: keyof Fields) =>
    errors[name] && (
      <span id={`${id}-${name}-error`} role="alert" className="text-destructive">
        {errors[name]}
      </span>
    )

  return (
    <div ref={root} tabIndex={-1} className="outline-none">
      {state === "sent" ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border p-8 text-center">
          <div role="status" className="text-sm font-medium">
            {t.sent}
          </div>
          <Button variant="outline" onClick={form.again}>
            {t.another}
          </Button>
        </div>
      ) : (
        <form
          noValidate
          aria-busy={busy}
          className="flex flex-col gap-3 text-sm"
          onSubmit={async (event) => {
            event.preventDefault()
            const bad = await form.submit()
            if (bad) document.getElementById(`${id}-${bad}`)?.focus()
          }}
        >
          <div className="text-muted-foreground">{t.contactLead}</div>
          <label className="flex flex-col gap-1.5">
            <span className="font-medium">{t.topic}</span>
            <select {...describe("topic")} disabled={busy} value={fields.topic} onChange={(e) => form.set("topic", e.target.value)} className="h-9 rounded-lg border bg-background px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive">
              <option value="">{t.pickTopic}</option>
              {topics.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          {error("topic")}
          <label className="flex flex-col gap-1.5">
            <span className="font-medium">{t.message}</span>
            <Textarea {...describe("message")} dir="auto" rows={5} maxLength={4000} readOnly={busy} value={fields.message} onChange={(e) => form.set("message", e.target.value)} />
          </label>
          {error("message")}
          {suggested.length > 0 && (
            <div className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3">
              <div role="status" className="font-medium">
                {t.suggestions}
              </div>
              <ArticleList articles={suggested} onOpen={onOpen} />
            </div>
          )}
          <label className="flex flex-col gap-1.5">
            <span className="font-medium">{t.email}</span>
            <Input {...describe("email")} type="email" dir="ltr" autoComplete="email" readOnly={busy} value={fields.email} onChange={(e) => form.set("email", e.target.value)} className="rtl:text-end" />
          </label>
          {error("email")}
          {form.failure && (
            <div role="alert" className="text-destructive">
              {form.failure}
            </div>
          )}
          <Button type="submit" disabled={busy} className="self-start">
            {busy ? t.sending : t.send}
          </Button>
        </form>
      )}
    </div>
  )
}
