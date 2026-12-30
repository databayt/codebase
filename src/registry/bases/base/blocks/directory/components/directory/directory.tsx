"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { DIRECTORY_DICTIONARY, type DirectoryLang, type DirectoryStrings } from "./dictionary"
import { EntryDetail } from "./entry-detail"
import { EntryForm } from "./entry-form"
import { EntryList } from "./entry-list"
import type { Draft } from "./logic"
import type {
  DirectoryEntry,
  DirectoryKind,
  DirectoryRemoveResult,
  DirectorySaveRequest,
  DirectorySaveResult,
} from "./types"
import { useEditor, type Target } from "./use-editor"
import { useEntries } from "./use-entries"

export type DirectoryProps = {
  entries: DirectoryEntry[]
  kinds: DirectoryKind[]
  /** Leave out to make the directory read-only. */
  save?: (request: DirectorySaveRequest) => Promise<DirectorySaveResult>
  remove?: (id: string) => Promise<DirectoryRemoveResult>
  selectedId?: string | null
  onSelectedIdChange?: (id: string | null) => void
  /** Defaults to the `[lang]` route param, then English. */
  lang?: DirectoryLang
  strings?: Partial<DirectoryStrings>
  className?: string
}

const NAMES: Record<keyof Draft, keyof DirectoryStrings> = {
  name: "name",
  kind: "kind",
  phones: "phones",
  emails: "emails",
  organisation: "organisation",
  address: "address",
  tags: "tags",
  note: "note",
}

export function Directory({ entries, kinds, save, remove, selectedId, onSelectedIdChange, lang, strings, className }: DirectoryProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...DIRECTORY_DICTIONARY[locale], ...strings }
  const records = useEntries(entries)
  const [removed, setRemoved] = React.useState("")
  const root = React.useRef<HTMLDivElement>(null)
  const search = React.useRef<HTMLInputElement>(null)
  const last = React.useRef<string | null>(null)

  const find = (selector: string) => root.current?.querySelector<HTMLElement>(selector)
  // On a narrow screen one pane hides the other, so the focus has to follow.
  function follow(target: Target) {
    setRemoved("")
    if (target.id) last.current = target.id
    requestAnimationFrame(() => {
      if (target.editing || target.id) {
        const list = find('[data-pane="list"]')
        // The form that held the focus may be gone.
        const lost = document.activeElement === document.body
        if (target.editing || lost || !list?.offsetParent) find("[data-heading]")?.focus()
      } else {
        const row = [...(root.current?.querySelectorAll<HTMLElement>("[data-entry]") ?? [])].find(
          (el) => el.dataset.entry === last.current
        )
        ;(row ?? search.current)?.focus()
      }
    })
  }

  const editor = useEditor({
    entries: records.list,
    defaultKind: kinds[0]?.id ?? "",
    save,
    onSaved: records.keep,
    selectedId,
    onSelectedIdChange,
    failedText: t.saveFailed,
    savedText: t.saved,
    onMove: follow,
  })
  const { at, entry, form, wanted } = editor
  const latest = React.useRef(editor)
  React.useEffect(() => {
    latest.current = editor
  })
  const open = at.editing || !!entry
  const nothing = { id: null, editing: false }

  async function drop(record: DirectoryEntry) {
    let result: DirectoryRemoveResult
    try {
      result = await remove!(record.id)
    } catch {
      result = { ok: false }
    }
    // The user may have moved on while this ran: leave what they are on alone.
    const here = latest.current.at.id === record.id
    if (!result.ok) {
      const reason = result.error ?? t.removeFailed
      if (!here) setRemoved(`${record.name}: ${reason}`)
      return reason
    }
    records.drop(record.id)
    setRemoved(t.removed.replace("{name}", () => record.name))
    if (!here) return
    latest.current.close()
    requestAnimationFrame(() => search.current?.focus())
  }

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="directory"
      className={cn("@container w-full text-start", className)}
    >
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {removed || editor.notice}
      </div>
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[18rem_minmax(0,1fr)]">
        <EntryList
          t={t}
          lang={locale}
          entries={records.list}
          kinds={kinds}
          openId={at.id}
          onOpen={(id) => (id === at.id ? follow(at) : editor.go({ id, editing: false }))}
          onAdd={save && (() => editor.go({ id: null, editing: true }))}
          searchRef={search}
          className={cn(open ? "hidden @3xl:flex" : "flex")}
        />
        <section
          aria-label={t.directory}
          data-pane="record"
          className={cn("min-w-0 flex-col gap-3 rounded-lg border p-4", open ? "flex" : "hidden @3xl:flex")}
        >
          {open && (
            <Button type="button" variant="ghost" data-back className="self-start @3xl:hidden" onClick={() => editor.go(nothing)}>
              <ArrowLeft aria-hidden className="rtl:rotate-180" />
              {t.back}
            </Button>
          )}
          {wanted && (
            <div role="alertdialog" aria-label={t.unsaved} data-unsaved onKeyDown={(e) => e.key === "Escape" && editor.stay()} className="flex flex-wrap items-center justify-end gap-2 rounded-lg bg-muted p-3 text-sm">
              <div className="me-auto font-medium">{t.unsaved}</div>
              <Button type="button" variant="outline" autoFocus onClick={editor.stay}>
                {t.stay}
              </Button>
              <Button type="button" variant="destructive" onClick={editor.discard}>
                {t.discard}
              </Button>
            </div>
          )}
          {form ? (
            <EntryForm
              key={at.id ?? "new"}
              t={t}
              title={at.id ? t.editTitle : t.newTitle}
              draft={form.draft}
              kinds={kinds}
              duplicates={editor.duplicates}
              busy={editor.busy}
              failure={editor.failure}
              unnamed={editor.tried && !form.draft.name.trim()}
              submitLabel={editor.gone ? t.saveAsNew : editor.duplicates.length ? t.saveAnyway : t.save}
              onChange={editor.change}
              onSubmit={() => void editor.submit()}
              onCancel={() => editor.go({ id: editor.gone ? null : at.id, editing: false })}
              onOpen={(id) => editor.go({ id, editing: false })}
            >
              {editor.gone && (
                <div role="alert" className="text-sm text-destructive">
                  {t.gone}
                </div>
              )}
              {form.clashes.length > 0 && (
                <div role="alert" data-clash className="flex flex-col items-start gap-2 rounded-lg border p-3 text-sm">
                  {t.clash.replace("{fields}", form.clashes.map((key) => t[NAMES[key]]).join(locale === "ar" ? "، " : ", "))}
                  <Button type="button" variant="outline" onClick={editor.useTheirs}>
                    {t.useTheirs}
                  </Button>
                </div>
              )}
            </EntryForm>
          ) : entry ? (
            <EntryDetail
              key={entry.id}
              t={t}
              entry={entry}
              kinds={kinds}
              onEdit={save && (() => editor.go({ id: entry.id, editing: true }))}
              onRemove={remove && (() => drop(entry))}
            />
          ) : (
            <div className="m-auto py-10 text-center text-sm text-muted-foreground">{t.pick}</div>
          )}
        </section>
      </div>
    </div>
  )
}
