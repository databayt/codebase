"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, Loader2, NotebookPen, Search, SquarePen, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { NOTES_DICTIONARY, type NotesLang, type NotesStrings } from "./dictionary"
import { NoteEditor } from "./note-editor"
import { NoteList } from "./note-list"
import { useNotes, type UseNotesOptions } from "./use-notes"

export type NotesProps = UseNotesOptions & {
  /** IANA name for the dates in the list. Defaults to the device's zone. */
  timeZone?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: NotesLang
  strings?: Partial<NotesStrings>
  className?: string
}

export function Notes({ timeZone, lang, strings, className, ...options }: NotesProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...NOTES_DICTIONARY[locale], ...strings }
  const notes = useNotes(options)
  const { openId, doc, setQuery } = notes
  const [typed, setTyped] = React.useState("")
  const root = React.useRef<HTMLDivElement>(null)
  const text = React.useRef<HTMLTextAreaElement>(null)
  // Where focus should land once the next screen is drawn: a note id, "text" or "list".
  const focusNext = React.useRef<string | null>(null)

  React.useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim()), 300)
    return () => clearTimeout(timer)
  }, [typed, setQuery])

  React.useEffect(() => {
    const target = focusNext.current
    if (!target) return
    if (target === "text") {
      if (!text.current || text.current.readOnly) return
      focusNext.current = null
      return text.current.focus()
    }
    focusNext.current = null
    const rows = [...(root.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])]
    const row = rows.find((el) => el.dataset.row === target) ?? rows[0]
    ;(row ?? root.current?.querySelector<HTMLElement>("input"))?.focus()
  })

  const date = (iso: string) => {
    const at = Date.parse(iso)
    if (Number.isNaN(at)) return ""
    return new Intl.DateTimeFormat(`${locale}-u-ca-gregory`, {
      timeZone,
      month: "short",
      day: "numeric",
    }).format(at)
  }

  const current = notes.notes.find((n) => n.id === openId)
  const failures = {
    create: t.createFailed,
    delete: t.removeFailed,
    restore: t.restoreFailed,
    pin: t.pinFailed,
  }

  async function create() {
    setTyped("")
    if (await notes.create()) focusNext.current = "text"
  }

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="notes"
      role="group"
      aria-label={t.notes}
      className={cn("@container w-full text-start", className)}
    >
      <div className="flex h-[32rem] max-h-[100dvh] flex-col overflow-hidden rounded-xl border bg-card">
        <div className="flex min-h-0 flex-1">
          <div
            className={cn(
              "min-w-0 flex-1 flex-col @2xl:flex @2xl:w-72 @2xl:flex-none @2xl:border-e",
              openId === null ? "flex" : "hidden"
            )}
          >
            <div className="flex items-center gap-2 border-b p-2">
              <div role="search" className="relative min-w-0 flex-1">
                <Search aria-hidden className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label={t.search}
                  placeholder={t.search}
                  dir="auto"
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                  onKeyDown={(event) => event.key === "Enter" && setQuery(typed.trim())}
                  className="ps-8 pe-9"
                />
                {typed && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.clearSearch}
                    onClick={() => {
                      setTyped("")
                      setQuery("")
                    }}
                    className="absolute end-1 top-1/2 -translate-y-1/2"
                  >
                    <X aria-hidden />
                  </Button>
                )}
              </div>
              {options.createNote && (
                <Button type="button" size="icon" aria-label={t.newNote} aria-disabled={notes.busy === "create"} onClick={() => void create()}>
                  <SquarePen aria-hidden />
                </Button>
              )}
            </div>
            <div role="status" className="text-center text-xs text-muted-foreground">
              {notes.loading ? (
                <div className="flex items-center justify-center gap-2 p-3">
                  <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />
                  {t.loading}
                </div>
              ) : (
                !notes.loadError &&
                !notes.notes.length && <div className="p-6">{notes.query ? t.noMatches : t.empty}</div>
              )}
            </div>
            {notes.loadError && (
              <div role="alert" className="flex flex-col items-center gap-2 p-3 text-center text-sm text-destructive">
                {notes.loadError === true ? t.listFailed : notes.loadError}
                <Button type="button" variant="outline" size="sm" onClick={notes.reload}>
                  {t.retry}
                </Button>
              </div>
            )}
            <NoteList
              t={t}
              notes={notes.notes}
              openId={openId}
              format={date}
              onOpen={(id) => {
                notes.open(id)
              }}
            />
          </div>

          <div className={cn("min-w-0 flex-1 flex-col @2xl:flex", openId === null ? "hidden" : "flex")}>
            {openId !== null && (
              <div className="border-b p-1 @2xl:hidden">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    focusNext.current = openId
                    notes.open(null)
                  }}
                >
                  <ArrowLeft className="rtl:rotate-180" aria-hidden />
                  {t.back}
                </Button>
              </div>
            )}
            {openId === null ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
                <NotebookPen className="size-8" aria-hidden />
                {t.pick}
              </div>
            ) : doc ? (
              <NoteEditor
                key={openId}
                t={t}
                doc={doc}
                textRef={text}
                readOnly={notes.readOnly || notes.busy === "delete"}
                pinned={Boolean(current?.pinned)}
                busy={notes.busy === "delete"}
                onChange={notes.edit}
                onBlur={notes.flush}
                onRetry={notes.flush}
                onKeepMine={notes.keepMine}
                onTakeTheirs={notes.takeTheirs}
                onPin={options.pinNote && current ? () => void notes.pin(openId, !current.pinned) : undefined}
                onDelete={
                  options.deleteNote
                    ? () => {
                        void notes.remove(openId).then((ok) => {
                          if (ok) focusNext.current = "list"
                        })
                      }
                    : undefined
                }
              />
            ) : notes.noteError ? (
              <div role="alert" className="flex flex-col items-center gap-2 p-6 text-center text-sm text-destructive">
                {notes.noteError === true ? t.noteFailed : notes.noteError}
                <Button type="button" variant="outline" size="sm" onClick={() => notes.open(openId)}>
                  {t.retry}
                </Button>
              </div>
            ) : (
              <div role="status" className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                {t.loading}
              </div>
            )}
          </div>
        </div>

        {notes.failure && (
          <div role="alert" className="border-t px-3 py-2 text-sm text-destructive">
            {notes.failure.error ?? failures[notes.failure.action]}
          </div>
        )}
        {notes.deleted && (
          <div className="flex items-center gap-2 border-t bg-muted/40 px-3 py-1.5 text-sm">
            <div role="status" className="me-auto min-w-0 truncate">
              {t.removed.replace("{title}", notes.deleted.title || t.untitled)}
            </div>
            {options.restoreNote && (
              <Button type="button" variant="outline" size="sm" aria-disabled={notes.busy === "restore"} onClick={() => void notes.restore()}>
                {t.undo}
              </Button>
            )}
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t.dismiss} onClick={notes.dismissDeleted}>
              <X aria-hidden />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
