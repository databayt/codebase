"use client"

import * as React from "react"
import { ImagePlus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

import type { FeedStrings } from "./dictionary"
import { keyFor, newKey, safeImage, settle } from "./logic"
import { Alert, useOnce } from "./parts"
import type { FeedActions, Post, Topic } from "./types"

type Picture = { id: string; name: string; url?: string; failed?: string }

type Draft = { text: string; topicId: string }
type Held = { key: string; body: string } | null

function readDraft(key: string): Draft & { held: Held } {
  try {
    const found = JSON.parse(localStorage.getItem(key) ?? "null")
    const { held } = found ?? {}
    return {
      text: String(found?.text ?? ""),
      topicId: String(found?.topicId ?? ""),
      held: typeof held?.key === "string" && typeof held.body === "string" ? held : null,
    }
  } catch {
    return { text: "", topicId: "", held: null }
  }
}

/** The key is kept with the text, so trying again after a reload posts once. */
function saveDraft(key: string, draft: Draft, held: Held) {
  try {
    if (draft.text) localStorage.setItem(key, JSON.stringify({ ...draft, held }))
    else localStorage.removeItem(key)
  } catch {
    // Private mode or a full quota: the composer works without a saved draft.
  }
}

export function Composer({
  t,
  topics,
  createPost,
  uploadImage,
  draftKey,
  onCreated,
}: {
  t: FeedStrings
  topics: Topic[]
  createPost: NonNullable<FeedActions["createPost"]>
  uploadImage?: FeedActions["uploadImage"]
  draftKey?: string
  onCreated: (post: Post) => void
}) {
  const [draft, setDraft] = React.useState<Draft>({ text: "", topicId: "" })
  const [pictures, setPictures] = React.useState<Picture[]>([])
  const [done, setDone] = React.useState(false)
  const [restored, setRestored] = React.useState(!draftKey)
  const { busy, error, run } = useOnce(t)
  const held = React.useRef<Held>(null)
  const box = React.useRef<HTMLTextAreaElement>(null)
  const picker = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (!draftKey) return
    void Promise.resolve().then(() => {
      const { held: key, ...found } = readDraft(draftKey)
      held.current ??= key
      // Anything typed before this ran wins.
      setDraft((now) => (now.text ? now : found))
      setRestored(true)
    })
  }, [draftKey])

  React.useEffect(() => {
    if (draftKey && restored) saveDraft(draftKey, draft, held.current)
  }, [draft, draftKey, restored])

  function addPictures(files: File[]) {
    for (const file of files.filter((f) => f.type.startsWith("image/"))) {
      const id = newKey()
      setPictures((list) => [...list, { id, name: file.name }])
      void settle(() => uploadImage!(file)).then((result) =>
        // A picture removed meanwhile is not found, and the answer is dropped.
        setPictures((list) =>
          list.map((p) =>
            p.id !== id ? p : result.ok ? { ...p, url: result.url } : { ...p, failed: result.error ?? t.uploadFailed }
          )
        )
      )
    }
  }

  const waiting = pictures.some((p) => !p.url)
  const text = draft.text.trim()
  // A saved draft can name a topic that has since gone.
  const topic = topics.some((x) => x.id === draft.topicId) ? draft.topicId : ""

  async function publish() {
    if ((!text && !pictures.length) || waiting) return
    const sent = draft
    const images = pictures.map((p) => p.url!)
    const topicId = topic || undefined
    const body = JSON.stringify([text, topicId, images])
    setDone(false)
    const ok = await run(async () => {
      const key = keyFor(held, body)
      if (draftKey) saveDraft(draftKey, draft, held.current)
      const result = await createPost({ key, text, topicId, images })
      if (result.ok) onCreated(result.post)
      return result
    })
    if (!ok) return
    held.current = null
    // Words typed while it was on its way stay in the box.
    setDraft((now) => (now.text === sent.text ? { ...now, text: "" } : now))
    setPictures((list) => list.filter((p) => !p.url || !images.includes(p.url)))
    setDone(true)
    box.current?.focus()
  }

  return (
    <form
      className="flex flex-col gap-2 rounded-xl border bg-card p-3"
      onSubmit={(event) => {
        event.preventDefault()
        void publish()
      }}
    >
      <Textarea
        ref={box}
        dir="auto"
        rows={3}
        aria-label={t.write}
        placeholder={t.write}
        value={draft.text}
        maxLength={5000}
        onChange={(e) => {
          setDone(false)
          setDraft((d) => ({ ...d, text: e.target.value }))
        }}
      />
      {pictures.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {pictures.map((p) => (
            <li key={p.id} className="m-0 flex items-center gap-2 rounded-lg border p-1 text-xs">
              {p.url && safeImage(p.url) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.url} alt="" className="size-10 rounded object-cover" />
              ) : null}
              <span className="max-w-28 truncate">{p.name}</span>
              {!p.url && (
                <span role="status" className={p.failed ? "text-destructive" : "text-muted-foreground"}>
                  {p.failed ?? t.uploading}
                </span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={busy}
                aria-label={t.removeImage.replace("{name}", p.name)}
                onClick={() => {
                  setPictures((list) => list.filter((x) => x.id !== p.id))
                  box.current?.focus()
                }}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {waiting && <div className="text-xs text-muted-foreground">{t.imagesWait}</div>}
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap items-center gap-2">
        {uploadImage && (
          <>
            <input
              ref={picker}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                addPictures([...(e.target.files ?? [])])
                e.target.value = ""
              }}
            />
            <Button type="button" variant="ghost" size="icon" aria-label={t.addImage} disabled={busy} onClick={() => picker.current?.click()}>
              <ImagePlus />
            </Button>
          </>
        )}
        {topics.length > 0 && (
          <select
            aria-label={t.topic}
            value={topic}
            onChange={(e) => setDraft((d) => ({ ...d, topicId: e.target.value }))}
            className="h-9 max-w-full rounded-lg border bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">{t.noTopic}</option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.label}
              </option>
            ))}
          </select>
        )}
        <span role="status" className="min-w-0 flex-1 text-xs text-muted-foreground">
          {done ? t.published : ""}
        </span>
        <Button type="submit" disabled={busy || waiting || (!text && !pictures.length)}>
          {busy ? t.publishing : t.publish}
        </Button>
      </div>
    </form>
  )
}
