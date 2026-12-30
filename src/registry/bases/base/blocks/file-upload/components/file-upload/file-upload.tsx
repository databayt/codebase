"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { CircleAlert, FileText, RotateCcw, Upload, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import {
  FILE_UPLOAD_DICTIONARY,
  type FileUploadLang,
  type FileUploadStrings,
} from "./dictionary"
import { formatBytes } from "./files"
import { useFileUpload, type UseFileUploadOptions } from "./use-file-upload"

export type FileUploadProps = UseFileUploadOptions & {
  /** Adds a hidden input per finished file, holding its url or id, for plain forms. */
  name?: string
  disabled?: boolean
  /** Defaults to the `[lang]` route param, then English. */
  lang?: FileUploadLang
  strings?: Partial<FileUploadStrings>
  className?: string
}

export function FileUpload({
  name,
  disabled,
  lang,
  strings,
  className,
  ...options
}: FileUploadProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...FILE_UPLOAD_DICTIONARY[locale], ...strings }
  const { accept, maxSize, maxFiles } = options
  const { items, rejected, busy, add, cancel, retry, remove } = useFileUpload(options)

  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const zone = React.useRef<HTMLButtonElement>(null)
  const [dragging, setDragging] = React.useState(false)
  const [blocked, setBlocked] = React.useState(false)
  // Where focus goes after a button disappears: a row index.
  const focusRow = React.useRef<number | null>(null)
  const justCancelled = React.useRef<string | null>(null)

  React.useEffect(() => {
    const at = focusRow.current
    if (at === null) return
    focusRow.current = null
    const buttons = root.current?.querySelectorAll<HTMLElement>("[data-dismiss]")
    const target = buttons?.[Math.min(at, buttons.length - 1)] ?? zone.current
    target?.focus()
  }, [items])

  // A form sent mid-upload would silently leave those files out.
  React.useEffect(() => {
    const form = name && busy ? root.current?.closest("form") : null
    if (!form) return
    const hold = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
      setBlocked(true)
    }
    form.addEventListener("submit", hold)
    return () => form.removeEventListener("submit", hold)
  }, [name, busy])

  const size = maxSize === undefined ? "" : formatBytes(maxSize, locale)
  const hints = [
    maxSize !== undefined && t.maxSize.replace("{size}", size),
    maxFiles !== undefined && t.maxFiles.replace("{n}", String(maxFiles)),
  ].filter(Boolean)
  const reasons = {
    type: t.wrongType,
    empty: t.empty,
    size: t.tooLarge.replace("{size}", size),
    count: t.tooMany.replace("{n}", String(maxFiles)),
  }
  const done = items.filter((item) => item.status === "done")
  const failed = items.filter((item) => item.status === "failed").length

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="file-upload"
      className={cn("w-full text-start", className)}
    >
      <button
        ref={zone}
        type="button"
        disabled={disabled}
        aria-describedby={hints.length ? `${id}-hint` : undefined}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          // Also when disabled, or the browser opens the dropped file.
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false)
          }
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          const files = Array.from(event.dataTransfer.files)
          if (!disabled && files.length) add(files)
        }}
        className={cn(
          "flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-10 text-center transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
          dragging ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
        )}
      >
        <Upload className="mb-2 size-8 text-muted-foreground" aria-hidden />
        <span className="text-sm font-medium">{maxFiles === 1 ? t.dropOne : t.drop}</span>
        <span className="text-sm text-muted-foreground">{t.browse}</span>
        {hints.length > 0 && (
          <span id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
            {hints.join(" · ")}
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={maxFiles !== 1}
        disabled={disabled}
        onChange={(event) => {
          add(Array.from(event.target.files ?? []))
          // So that picking the same file again still fires.
          event.target.value = ""
        }}
      />

      {rejected.length > 0 && (
        <div
          role="alert"
          className="mt-3 flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="min-w-0">
            <div className="font-medium">{t.rejected}</div>
            {rejected.map((file, i) => (
              <div key={i} className="break-words">
                <bdi className="font-medium">{file.name}</bdi> — {reasons[file.reason]}
              </div>
            ))}
          </div>
        </div>
      )}

      {blocked && busy && (
        <div role="alert" className="mt-3 text-sm text-destructive">
          {t.wait}
        </div>
      )}

      {items.length > 0 && (
        <ul aria-label={t.list} className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
          {items.map((item, index) => {
            const active = item.status === "queued" || item.status === "uploading"
            const file = item.file.name
            return (
              <li
                key={item.key}
                data-status={item.status}
                className="m-0 flex items-center gap-3 rounded-lg border bg-card p-2"
              >
                <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                  <FileText className="size-5 text-muted-foreground" aria-hidden />
                  {item.preview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.preview}
                      alt=""
                      className="absolute inset-0 size-full object-cover"
                      onError={(event) => (event.currentTarget.hidden = true)}
                    />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    <bdi>{file}</bdi>
                  </div>
                  {item.status === "failed" ? (
                    <div role="alert" className="text-xs break-words text-destructive">
                      {item.error ?? t.failed}
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground">
                      {formatBytes(item.file.size, locale)} · {t[item.status]}
                      {item.status === "uploading" && ` ${Math.round(item.progress)}%`}
                    </div>
                  )}
                  {item.status === "uploading" && (
                    <div
                      role="progressbar"
                      aria-label={file}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(item.progress)}
                      className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full bg-primary transition-[width] motion-reduce:transition-none"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                </div>
                {(item.status === "failed" || item.status === "cancelled") && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t.retry.replace("{name}", file)}
                    onClick={() => {
                      focusRow.current = index
                      retry(item.key)
                    }}
                  >
                    <RotateCcw aria-hidden />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  data-dismiss=""
                  aria-label={(active ? t.cancel : t.remove).replace("{name}", file)}
                  onClick={(event) => {
                    // A double click on Cancel must not go on to remove the file. Other
                    // fast clicks count: the next row slides under the pointer.
                    if (event.detail > 1 && justCancelled.current === item.key) return
                    justCancelled.current = active ? item.key : null
                    if (active) return cancel(item.key)
                    focusRow.current = index
                    remove(item.key)
                  }}
                >
                  <X aria-hidden />
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      <div role="status" className="sr-only">
        {items.length > 0 &&
          t.summary
            .replace("{done}", String(done.length))
            .replace("{total}", String(items.length))}
        {failed > 0 && ` ${t.summaryFailed.replace("{failed}", String(failed))}`}
      </div>

      {name &&
        done.map((item) => (
          <input key={item.key} type="hidden" name={name} value={item.url ?? item.id ?? ""} />
        ))}
    </div>
  )
}
