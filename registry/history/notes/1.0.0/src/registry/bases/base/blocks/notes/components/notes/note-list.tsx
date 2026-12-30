import type * as React from "react"
import { Pin } from "lucide-react"

import { cn } from "@/lib/utils"

import type { NotesStrings } from "./dictionary"
import type { NoteSummary } from "./use-notes"

/** Pinned notes first. Up and Down move between rows. */
export function NoteList({
  t,
  notes,
  openId,
  format,
  onOpen,
}: {
  t: NotesStrings
  notes: NoteSummary[]
  openId: string | null
  format: (date: string) => string
  onOpen: (id: string) => void
}) {
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
    if (!step) return
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-row]")]
    const next = rows[rows.indexOf(document.activeElement as HTMLElement) + step]
    if (!next) return
    event.preventDefault()
    next.focus()
  }

  const pinned = notes.filter((n) => n.pinned)
  const others = notes.filter((n) => !n.pinned)
  const group = (label: string, list: NoteSummary[]) =>
    list.length > 0 && (
      <div role="group" aria-label={label}>
        {pinned.length > 0 && (
          <div aria-hidden className="px-3 pt-3 pb-1 text-xs font-medium text-muted-foreground">
            {label}
          </div>
        )}
        <ul className="m-0 list-none p-0">
          {list.map((note) => (
            <li key={note.id} className="m-0 border-b">
              <button
                type="button"
                data-row={note.id}
                aria-current={note.id === openId ? "true" : undefined}
                onClick={() => onOpen(note.id)}
                className={cn(
                  "block w-full px-3 py-2.5 text-start outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  note.id === openId && "bg-muted"
                )}
              >
                <span className="flex items-center gap-1.5">
                  {note.pinned && <Pin className="size-3 shrink-0 text-muted-foreground" aria-hidden />}
                  <span dir="auto" className="min-w-0 flex-1 truncate text-start text-sm font-medium">
                    {note.title || t.untitled}
                  </span>
                </span>
                <span className="flex gap-2 text-xs text-muted-foreground">
                  <span className="shrink-0">{format(note.updatedAt)}</span>
                  <span dir="auto" className="min-w-0 flex-1 truncate">
                    {note.preview}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    )

  return (
    <div onKeyDown={onKeyDown} className="min-h-0 flex-1 overflow-y-auto">
      {group(t.pinned, pinned)}
      {group(t.others, others)}
    </div>
  )
}
