"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { BlockField, Grow } from "./block-field"
import { ARTICLE_DICTIONARY, type ArticleLang, type ArticleStrings } from "./dictionary"
import { ImageField, useUploads } from "./image-field"
import { ArticlePreview } from "./preview"
import { formatInstant, joinMarks, newBlock, newKey, paragraphs, sliceMarks, slugFrom, zonedInstant } from "./text"
import type { Article, ArticleBlock, BlockType, SaveRequest, SaveResult, UploadResult } from "./types"
import { useArticle } from "./use-article"

export type ArticleEditorProps = {
  article: Article
  onSave: (request: SaveRequest) => Promise<SaveResult>
  onUpload: (file: File) => Promise<UploadResult>
  /** IANA name. The publish time is read on this zone's clock. */
  timeZone: string
  /** Turns a title into Latin letters before the address is made. */
  transliterate?: (title: string) => string
  autosaveMs?: number
  /** Names the unsaved copy kept on this device. */
  storageKey?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ArticleLang
  strings?: Partial<ArticleStrings>
  className?: string
}

const TYPES: BlockType[] = ["paragraph", "heading", "list", "quote", "image", "code", "divider"]
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all)

export function ArticleEditor({ article, onSave, onUpload, timeZone, transliterate, autosaveMs = 2000, storageKey = "article-editor", lang, strings, className }: ArticleEditorProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...ARTICLE_DICTIONARY[locale], ...strings }
  const store = useArticle({ article, onSave, autosaveMs, storageKey })
  const { form, edit, epoch } = store

  const [removed, setRemoved] = React.useState<{ block: ArticleBlock; at: number; epoch: number } | null>(null)
  const uploads = useUploads(onUpload, (place, url) => {
    edit((now) =>
      place === "cover"
        ? { ...now, cover: { url, alt: now.cover?.alt ?? "" } }
        : { ...now, blocks: now.blocks.map((b) => (b.id === place && b.type === "image" ? { ...b, url } : b)) }
    )
    // Deleted while it was on its way: undo brings it back with its picture.
    setRemoved((now) => (now && now.block.id === place && now.block.type === "image" ? { ...now, block: { ...now.block, url } } : now))
  }, epoch)

  React.useEffect(() => {
    if (!uploads.busy) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [uploads.busy])

  // An address that does not come from its title was chosen by somebody.
  const chosen = ({ slug, title }: { slug: string; title: string }) => !!slug && slug !== slugFrom(title, transliterate)
  const typed = React.useRef(false)
  const slugId = React.useId()
  const [preview, setPreview] = React.useState(false)
  const [when, setWhen] = React.useState("")
  const [tried, setTried] = React.useState<"" | "publish" | "schedule">("")
  const [past, setPast] = React.useState("")
  // A time typed for one article is not for the next.
  const [timed, setTimed] = React.useState(epoch)
  if (timed !== epoch) {
    setTimed(epoch)
    setWhen("")
    setTried("")
    setPast("")
  }

  const root = React.useRef<HTMLDivElement>(null)
  const wanted = React.useRef<{ selector: string; caret?: number } | null>(null)
  const held = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    let target = wanted.current
    wanted.current = null
    // A button that left the page took the focus with it.
    if (!target && held.current && !held.current.isConnected && document.activeElement === document.body) {
      const block = held.current.dataset.in
      target = { selector: block ? `[data-image="${CSS.escape(block)}"] button|[data-block="${CSS.escape(block)}"] button:not(:disabled)` : "[data-slot=article-status]" }
      held.current = null
    }
    if (!target) return
    // Tried in order: a list given to the browser would answer in page order.
    const found = [...target.selector.split("|"), "[data-slot=article-status]"]
      .map((selector) => root.current?.querySelector<HTMLElement>(selector))
      .find(Boolean)
    found?.focus()
    if (target.caret !== undefined && found instanceof HTMLTextAreaElement) found.setSelectionRange(target.caret, target.caret)
  })

  const textOf = (id: string, caret?: number) => ({
    selector: ["textarea", "[data-part=choose]", "[data-part=remove]"].map((part) => `[data-block="${CSS.escape(id)}"] ${part}`).join("|"),
    caret,
  })
  const blocks = (change: (list: ArticleBlock[]) => ArticleBlock[]) => edit((now) => ({ ...now, blocks: change(now.blocks) }))
  const replace = (at: number, count: number, ...added: ArticleBlock[]) => blocks((list) => [...list.slice(0, at), ...added, ...list.slice(at + count)])

  function move(at: number, step: -1 | 1) {
    const to = at + step
    if (to < 0 || to >= form.blocks.length) return
    const block = form.blocks[at]
    const had = document.activeElement as HTMLElement | null
    const part = had?.dataset.part
    blocks((list) => {
      const next = [...list]
      next.splice(to, 0, ...next.splice(at, 1))
      return next
    })
    // At an end the arrow just pressed switches off: take the other one.
    const own = `[data-block="${CSS.escape(block.id)}"]`
    const atEnd = to === 0 || to === form.blocks.length - 1
    wanted.current = part
      ? { selector: `${own} [data-part=${atEnd ? (step < 0 ? "down" : "up") : part}]` }
      : textOf(block.id, had instanceof HTMLTextAreaElement ? had.selectionStart : undefined)
  }

  function remove(at: number) {
    setRemoved({ block: form.blocks[at], at, epoch })
    replace(at, 1)
    wanted.current = { selector: "[data-part=undo-delete]" }
  }

  function undo() {
    if (!removed) return
    blocks((list) => [...list.slice(0, removed.at), removed.block, ...list.slice(removed.at)])
    setRemoved(null)
    wanted.current = textOf(removed.block.id)
  }

  function add(type: BlockType) {
    const block = newBlock(type)
    blocks((list) => [...list, block])
    wanted.current = textOf(block.id)
  }

  function onKey(event: React.KeyboardEvent<HTMLTextAreaElement>, at: number) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault()
      return move(at, event.key === "ArrowUp" ? -1 : 1)
    }
    const block = form.blocks[at]
    if (!("marks" in block) || event.ctrlKey || event.metaKey) return
    const { selectionStart: from, selectionEnd: to } = event.currentTarget
    if (event.key === "Enter" && !event.shiftKey && block.type !== "list") {
      event.preventDefault()
      const head = { ...block, text: block.text.slice(0, from), marks: sliceMarks(block.marks, 0, from) }
      const tail: ArticleBlock = {
        id: newKey(),
        type: block.type === "quote" ? "quote" : "paragraph",
        text: block.text.slice(to),
        marks: sliceMarks(block.marks, to, block.text.length),
      }
      replace(at, 1, head, tail)
      wanted.current = textOf(tail.id, 0)
    } else if (event.key === "Backspace" && from === 0 && to === 0) {
      const before = form.blocks[at - 1]
      if (before && "marks" in before) {
        event.preventDefault()
        // A list joins on a new line, so its last item stays its own.
        const gap = before.type === "list" && before.text && block.text ? "\n" : ""
        const joined = before.text + gap + block.text
        replace(at - 1, 2, { ...before, text: joined, marks: joinMarks(before.marks, block.marks, before.text.length + gap.length) })
        wanted.current = textOf(before.id, before.text.length)
      } else if (!block.text) {
        event.preventDefault()
        remove(at)
      }
    }
  }

  function onPaste(event: React.ClipboardEvent<HTMLTextAreaElement>, at: number) {
    const block = form.blocks[at]
    if (!("marks" in block) || block.type === "list") return
    const pasted = paragraphs(event.clipboardData.getData("text/plain"))
    if (pasted.length < 2) return
    event.preventDefault()
    const { selectionStart: from, selectionEnd: to } = event.currentTarget
    const added: ArticleBlock[] = pasted.slice(1).map((text) => ({ id: newKey(), type: "paragraph", text, marks: [] }))
    const last = added[added.length - 1] as Extract<ArticleBlock, { type: "paragraph" }>
    const caret = last.text.length
    last.marks = sliceMarks(block.marks, to, block.text.length).map((m) => ({ ...m, from: m.from + caret, to: m.to + caret }))
    last.text += block.text.slice(to)
    replace(at, 1, { ...block, text: block.text.slice(0, from) + pasted[0], marks: sliceMarks(block.marks, 0, from) }, ...added)
    wanted.current = textOf(last.id, caret)
  }

  function setTitle(title: string) {
    edit((now) => ({ ...now, title, slug: store.status === "draft" && !chosen(now) ? slugFrom(title, transliterate) : now.slug }))
  }

  const instant = when ? zonedInstant(when, timeZone) : null
  const problem = (action: "publish" | "schedule") => {
    if (!form.title.trim()) return t.needTitle
    if (!form.slug.trim()) return t.needSlug
    if (action === "publish") return ""
    if (!when) return t.needTime
    if (instant === null) return t.skipped
    return past === when ? t.past : ""
  }

  function publish(action: "publish" | "schedule") {
    setTried(action)
    // The clock is read at the press, never while drawing.
    const gone = action === "schedule" && instant !== null && instant <= Date.now()
    setPast(gone ? when : "")
    if (gone || uploads.busy || !form.title.trim() || !form.slug.trim()) return
    if (action === "schedule" && instant === null) return
    void store.send(action, action === "schedule" ? new Date(instant!).toISOString() : undefined)
  }

  function updateLive() {
    if (!store.dirty) return
    setTried("publish")
    if (form.title.trim() && form.slug.trim()) void store.send("save")
  }

  const failed = !!store.failure && !store.saving
  const status = store.conflict ? t.dirty : store.saving ? t.saving : failed ? t.failed : store.dirty ? t.dirty : t.saved
  const field = "flex flex-col gap-1 text-sm font-medium"
  const box = "flex flex-col gap-2 rounded-lg border-2 p-3"
  const live = store.status !== "draft"
  const error = tried ? problem(tried) : ""

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="article-editor"
      onFocusCapture={(event) => {
        const target = event.target as HTMLElement
        target.dataset.in = target.closest<HTMLElement>("[data-block]")?.dataset.block ?? target.closest<HTMLElement>("[data-image]")?.dataset.image ?? ""
        held.current = target
      }}
      className={cn("mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 text-start text-foreground", className)}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span data-slot="article-state" className="rounded-full border px-2 py-0.5 text-xs font-medium">
          {store.status === "scheduled" ? fill(t.scheduled, { when: formatInstant(store.publishAt ?? "", locale, timeZone) }) : t[store.status]}
        </span>
        <span data-slot="article-status" role="status" tabIndex={-1} className={cn("text-sm outline-none focus-visible:underline", failed ? "text-destructive" : "text-muted-foreground")}>
          {status}
        </span>
        {failed ? (
          <Button type="button" variant="outline" className="h-10" data-part="retry" onClick={() => void store.send(store.failure!.action, store.failure!.publishAt)}>
            {t.retry}
          </Button>
        ) : null}
        <Button type="button" variant="outline" className="ms-auto h-10" aria-pressed={preview} data-part="preview" onClick={() => setPreview(!preview)}>
          {preview ? t.edit : t.preview}
        </Button>
      </div>
      {failed && store.failure!.error ? (
        <div role="alert" className="text-sm text-destructive">
          {store.failure!.error}
        </div>
      ) : null}

      {store.offer ? (
        <div data-slot="article-offer" role="alert" className={box}>
          <div className="text-sm font-medium">{store.offer.version < store.version ? t.offerOld : t.offer}</div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-10" data-part="restore" onClick={store.restore}>
              {t.restore}
            </Button>
            <Button type="button" variant="ghost" className="h-10" data-part="discard" onClick={store.discard}>
              {t.discard}
            </Button>
          </div>
        </div>
      ) : null}
      {store.conflict ? (
        <div data-slot="article-conflict" role="alert" className={cn(box, "border-destructive")}>
          <div className="text-sm font-medium">{t.conflict}</div>
          <div className="text-sm">{fill(t.theirs, { title: store.conflict.title || t.untitled })}</div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-10" data-part="keep-mine" onClick={store.keepMine}>
              {t.keepMine}
            </Button>
            <Button type="button" variant="outline" className="h-10" data-part="take-theirs" onClick={store.takeTheirs}>
              {t.takeTheirs}
            </Button>
          </div>
        </div>
      ) : null}

      {preview ? (
        <ArticlePreview article={form} untitled={t.untitled} />
      ) : (
        <>
          <label className={field}>
            {t.title}
            <Input name="title" dir="auto" className="h-12 text-xl font-semibold" maxLength={200} value={form.title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <div className={field}>
            <label htmlFor={slugId}>{t.slug}</label>
            <div className="flex gap-2">
              <Input
                id={slugId}
                name="slug"
                dir="auto"
                className="h-10 min-w-0 flex-1"
                maxLength={100}
                value={form.slug}
                onChange={(e) => {
                  const slug = e.target.value
                  typed.current = true
                  edit((now) => ({ ...now, slug }))
                }}
                onBlur={() => {
                  // Only what was typed is tidied: passing through must not change a live address.
                  if (typed.current) edit((now) => ({ ...now, slug: slugFrom(now.slug) || slugFrom(now.title, transliterate) }))
                  typed.current = false
                }}
              />
              {chosen(form) ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10"
                  data-part="slug-auto"
                  onClick={() => {
                    edit((now) => ({ ...now, slug: slugFrom(now.title, transliterate) }))
                    wanted.current = { selector: "input[name=slug]" }
                  }}
                >
                  {t.slugAuto}
                </Button>
              ) : null}
            </div>
          </div>
          <label className={field}>
            {t.summary}
            <Grow name="summary" dir="auto" maxLength={500} className="font-normal" value={form.summary} onChange={(e) => edit((now) => ({ ...now, summary: e.target.value }))} />
          </label>
          <div className={field}>
            {t.cover}
            <ImageField
              place="cover"
              label={t.cover}
              url={form.cover?.url ?? ""}
              alt={form.cover?.alt ?? ""}
              store={uploads}
              t={t}
              onAlt={(alt) => edit((now) => ({ ...now, cover: now.cover && { ...now.cover, alt } }))}
              onRemove={() => edit((now) => ({ ...now, cover: null }))}
            />
          </div>

          <div className="text-sm font-medium">{t.body}</div>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {form.blocks.map((block, at) => (
              <React.Fragment key={block.id}>
                {removed?.epoch === epoch && removed.at === at ? <Removed text={fill(t.removed, { kind: t[removed.block.type] })} undo={t.undo} onUndo={undo} /> : null}
                <BlockField
                  block={block}
                  first={at === 0}
                  last={at === form.blocks.length - 1}
                  t={t}
                  uploads={uploads}
                  onChange={(next) => blocks((list) => list.map((b) => (b.id === next.id ? next : b)))}
                  onMove={(step) => move(at, step)}
                  onRemove={() => remove(at)}
                  onKey={(event) => onKey(event, at)}
                  onPaste={(event) => onPaste(event, at)}
                />
              </React.Fragment>
            ))}
            {removed?.epoch === epoch && removed.at >= form.blocks.length ? <Removed text={fill(t.removed, { kind: t[removed.block.type] })} undo={t.undo} onUndo={undo} /> : null}
          </ol>
          <div role="group" aria-label={t.add} className="flex flex-wrap gap-2">
            {TYPES.map((type) => (
              <Button key={type} type="button" variant="outline" className="h-10" data-add={type} onClick={() => add(type)}>
                {t[type]}
              </Button>
            ))}
          </div>
        </>
      )}

      <div className="flex flex-col gap-2 border-t pt-3">
        {error ? (
          <div role="alert" className="text-sm font-medium text-destructive">
            {error}
          </div>
        ) : null}
        <div className="flex flex-wrap items-end gap-2">
          {live ? (
            <>
              <Button type="button" className="h-11" data-part="update" aria-disabled={!store.dirty} onClick={updateLive}>
                {t.update}
              </Button>
              <Button type="button" variant="outline" className="h-11" data-part="unpublish" onClick={() => void store.send("unpublish")}>
                {t.unpublish}
              </Button>
            </>
          ) : null}
          {store.status !== "published" ? (
            <>
              <Button type="button" className="h-11" data-part="publish" aria-disabled={uploads.busy} onClick={() => publish("publish")}>
                {uploads.busy ? t.uploading : t.publish}
              </Button>
              <label className={cn(field, "ms-auto")}>
                {t.when}
                <Input type="datetime-local" name="when" dir="ltr" className="h-11" value={when} onChange={(e) => setWhen(e.target.value)} />
              </label>
              <Button type="button" variant="outline" className="h-11" data-part="schedule" aria-disabled={uploads.busy} onClick={() => publish("schedule")}>
                {t.schedule}
              </Button>
            </>
          ) : null}
        </div>
        {store.status !== "published" ? (
          <div data-slot="article-when" className="text-sm text-muted-foreground">
            {fill(t.zone, { zone: timeZone })}
            {instant !== null ? ` · ${fill(t.willAppear, { when: formatInstant(instant, locale, timeZone) })}` : ""}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function Removed({ text, undo, onUndo }: { text: string; undo: string; onUndo: () => void }) {
  return (
    <li className="m-0 flex items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-1">
      <span role="status" className="text-sm">
        {text}
      </span>
      <Button type="button" variant="outline" className="h-10" data-part="undo-delete" onClick={onUndo}>
        {undo}
      </Button>
    </li>
  )
}
