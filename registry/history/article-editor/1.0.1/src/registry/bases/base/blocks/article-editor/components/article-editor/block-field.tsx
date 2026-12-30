"use client"

import * as React from "react"
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { ArticleStrings } from "./dictionary"
import { ImageField, type useUploads } from "./image-field"
import { Rich } from "./preview"
import { safeHref, shiftMarks, toggleMark } from "./text"
import type { ArticleBlock } from "./types"

/** A plain text area as tall as what is in it. */
export function Grow({ className, ...props }: React.ComponentProps<"textarea">) {
  const ref = React.useRef<HTMLTextAreaElement>(null)
  React.useLayoutEffect(() => {
    const area = ref.current
    if (!area) return
    const fit = () => {
      area.style.height = "auto"
      area.style.height = `${area.scrollHeight + 2}px`
    }
    fit()
    // A narrower box wraps the same words over more lines. Only the width
    // matters, or setting the height would call this again for ever.
    let width = area.offsetWidth
    const watch = new ResizeObserver(() => {
      if (area.offsetWidth === width) return
      width = area.offsetWidth
      fit()
    })
    watch.observe(area)
    return () => watch.disconnect()
  }, [props.value])
  return (
    <textarea
      ref={ref}
      rows={1}
      className={cn("w-full resize-none overflow-hidden rounded-md border border-input bg-background px-3 py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      {...props}
    />
  )
}

type Props = {
  block: ArticleBlock
  first: boolean
  last: boolean
  t: ArticleStrings
  uploads: ReturnType<typeof useUploads>
  onChange: (block: ArticleBlock) => void
  onMove: (step: -1 | 1) => void
  onRemove: () => void
  onKey: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
  onPaste: (event: React.ClipboardEvent<HTMLTextAreaElement>) => void
}

export function BlockField({ block, first, last, t, uploads, onChange, onMove, onRemove, onKey, onPaste }: Props) {
  const root = React.useRef<HTMLLIElement>(null)
  const [link, setLink] = React.useState<{ from: number; to: number; href: string; tried: boolean } | null>(null)
  const [hint, setHint] = React.useState(false)
  const area = () => root.current?.querySelector("textarea")
  const icon = "size-10"
  const name = t[block.type]

  function selection() {
    const field = area()
    const from = field?.selectionStart ?? 0
    const to = field?.selectionEnd ?? 0
    setHint(from === to)
    return from === to ? null : { from, to }
  }

  function style(type: "bold" | "italic") {
    const range = selection()
    if (range && "marks" in block) onChange({ ...block, marks: toggleMark(block.marks, { type, ...range }) })
    area()?.focus()
  }

  function askLink() {
    const range = selection()
    if (range) setLink({ ...range, href: "", tried: false })
    else area()?.focus()
  }

  function addLink() {
    if (!link || !("marks" in block)) return
    const href = safeHref(link.href.trim())
    if (!href) return setLink({ ...link, tried: true })
    onChange({ ...block, marks: toggleMark(block.marks, { type: "link", from: link.from, to: link.to, href }) })
    setLink(null)
    area()?.focus()
  }

  return (
    <li ref={root} data-block={block.id} data-kind={block.type} className="m-0 flex flex-col gap-1 rounded-lg border p-2">
      <div className="flex flex-wrap items-center gap-1">
        <span className="me-auto px-1 text-xs max-sm:basis-full font-medium text-muted-foreground">{name}</span>
        {"marks" in block ? (
          <>
            {/* Pressing must not take the selection away from the text. */}
            <Button type="button" variant="ghost" className={cn(icon, "font-bold")} aria-label={t.bold} data-part="bold" onMouseDown={(e) => e.preventDefault()} onClick={() => style("bold")}>
              B
            </Button>
            <Button type="button" variant="ghost" className={cn(icon, "italic")} aria-label={t.italic} data-part="italic" onMouseDown={(e) => e.preventDefault()} onClick={() => style("italic")}>
              I
            </Button>
            <Button type="button" variant="ghost" className="h-10" data-part="link" onMouseDown={(e) => e.preventDefault()} onClick={askLink}>
              {t.link}
            </Button>
          </>
        ) : null}
        <Button type="button" variant="ghost" className={icon} data-part="up" aria-label={`${t.up}: ${name}`} disabled={first} onClick={() => onMove(-1)}>
          <ArrowUp aria-hidden />
        </Button>
        <Button type="button" variant="ghost" className={icon} data-part="down" aria-label={`${t.down}: ${name}`} disabled={last} onClick={() => onMove(1)}>
          <ArrowDown aria-hidden />
        </Button>
        <Button type="button" variant="ghost" className={icon} data-part="remove" aria-label={`${t.remove}: ${name}`} onClick={onRemove}>
          <Trash2 aria-hidden />
        </Button>
      </div>

      {block.type === "divider" ? (
        <div role="separator" className="my-3 border-t-2" />
      ) : block.type === "image" ? (
        <ImageField place={block.id} label={name} url={block.url} alt={block.alt} store={uploads} t={t} onAlt={(alt) => onChange({ ...block, alt })} onRemove={() => onChange({ ...block, url: "", alt: "" })} />
      ) : (
        <Grow
          dir={block.type === "code" ? "ltr" : "auto"}
          aria-label={name}
          placeholder={block.type === "list" ? t.listHint : name}
          value={block.text}
          spellCheck={block.type !== "code"}
          className={cn(
            block.type === "heading" && "text-xl font-semibold",
            block.type === "quote" && "border-s-4 italic",
            block.type === "code" && "text-start font-mono text-sm"
          )}
          onChange={(event) => {
            setHint(false)
            setLink(null)
            const text = event.target.value
            onChange("marks" in block ? { ...block, text, marks: shiftMarks(block.marks, block.text, text) } : { ...block, text })
          }}
          onKeyDown={(event) => {
            const command = (event.ctrlKey || event.metaKey) && !event.altKey
            const keys: Record<string, () => void> = { KeyB: () => style("bold"), KeyI: () => style("italic"), KeyK: askLink }
            const act = command && "marks" in block ? keys[event.code] : undefined
            if (act) {
              event.preventDefault()
              return act()
            }
            onKey(event)
          }}
          onPaste={onPaste}
        />
      )}

      {hint ? (
        <div role="status" className="text-sm text-muted-foreground">
          {t.selectFirst}
        </div>
      ) : null}
      {link ? (
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap gap-2">
            <Input
              autoFocus
              dir="ltr"
              className="h-10 min-w-40 flex-1"
              value={link.href}
              aria-label={t.address}
              placeholder={t.address}
              aria-invalid={link.tried && !safeHref(link.href.trim())}
              onChange={(e) => setLink({ ...link, href: e.target.value })}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                if (e.key === "Enter") {
                  e.preventDefault()
                  addLink()
                } else if (e.key === "Escape") {
                  setLink(null)
                  area()?.focus()
                }
              }}
            />
            <Button type="button" className="h-10" data-part="add-link" onClick={addLink}>
              {t.addLink}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-10"
              onClick={() => {
                setLink(null)
                area()?.focus()
              }}
            >
              {t.cancel}
            </Button>
          </div>
          {link.tried && !safeHref(link.href.trim()) ? (
            <div role="alert" className="text-sm text-destructive">
              {t.badAddress}
            </div>
          ) : null}
        </div>
      ) : null}
      {"marks" in block && block.marks.length ? (
        <div data-slot="article-marked" className="rounded-md bg-muted px-3 py-1 text-sm break-words whitespace-pre-wrap" dir="auto">
          <Rich text={block.text} marks={block.marks} />
          {block.marks.map((mark, i) =>
            mark.type === "link" ? (
              <Button key={i} type="button" variant="ghost" className="h-8 text-xs" data-part="unlink" onClick={() => {
                onChange({ ...block, marks: block.marks.filter((m) => m !== mark) })
                area()?.focus()
              }}>
                {t.removeLink}: <bdi>{block.text.slice(mark.from, mark.to)}</bdi>
              </Button>
            ) : null
          )}
        </div>
      ) : null}
    </li>
  )
}
