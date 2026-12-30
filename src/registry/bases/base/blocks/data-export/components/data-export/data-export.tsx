"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Download, FileDown, Loader2, Printer } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

import { downloadCsv, toCsv } from "./csv"
import {
  DATA_EXPORT_DICTIONARY,
  type DataExportLang,
  type DataExportStrings,
} from "./dictionary"
import { printTable } from "./print"
import { toTable, type ExportColumn } from "./table"

export type LoadRows<T> = () => Promise<
  { ok: true; rows: T[] } | { ok: false; error?: string }
>

export type DataExportProps<T> = {
  columns: ExportColumn<T>[]
  /** The rows, or a call that fetches them when the user picks an export. */
  rows: T[] | LoadRows<T>
  /** Without the extension. */
  fileName?: string
  /** Heading of the printed page. Defaults to the file name. */
  title?: string
  /** Some spreadsheet locales expect ";". */
  delimiter?: "," | ";" | "\t"
  disabled?: boolean
  /** Defaults to the `[lang]` route param, then English. */
  lang?: DataExportLang
  strings?: Partial<DataExportStrings>
  className?: string
}

export function DataExport<T>({
  columns,
  rows,
  fileName = "export",
  title,
  delimiter,
  disabled,
  lang,
  strings,
  className,
}: DataExportProps<T>) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...DATA_EXPORT_DICTIONARY[locale], ...strings }
  const dir = locale === "ar" ? "rtl" : "ltr"

  const [loading, setLoading] = React.useState(false)
  const [note, setNote] = React.useState<{ text: string; error?: boolean } | null>(null)
  const busy = React.useRef(false)
  const alive = React.useRef(true)
  const removeFrame = React.useRef<(() => void) | null>(null)

  React.useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      removeFrame.current?.()
    }
  }, [])

  async function run(kind: "csv" | "print") {
    if (busy.current) return
    busy.current = true
    setLoading(true)
    setNote(null)
    try {
      const result = Array.isArray(rows) ? ({ ok: true, rows } as const) : await rows()
      if (!alive.current) return
      if (!result.ok) return setNote({ text: result.error ?? t.failed, error: true })
      if (!result.rows.length) return setNote({ text: t.empty, error: true })
      const headers = columns.map((column) => column.header)
      const table = toTable(columns, result.rows, t)
      const count = String(result.rows.length)
      if (kind === "csv") {
        downloadCsv(toCsv(headers, table, delimiter), fileName)
      } else {
        const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date())
        removeFrame.current?.()
        removeFrame.current = printTable({
          title: title ?? fileName,
          meta: `${date} · ${t.count.replace("{n}", count)}`,
          dir,
          lang: locale,
          headers,
          rows: table,
        })
      }
      setNote({ text: (kind === "csv" ? t.downloaded : t.printing).replace("{n}", count) })
    } catch {
      if (alive.current) setNote({ text: t.failed, error: true })
    } finally {
      busy.current = false
      if (alive.current) setLoading(false)
    }
  }

  return (
    <div
      dir={dir}
      data-slot="data-export"
      className={cn("inline-flex flex-col items-start gap-1.5 text-start", className)}
    >
      <DropdownMenu>
        {/* Not disabled while loading, so it keeps the focus the menu returns. */}
        <DropdownMenuTrigger
          type="button"
          disabled={disabled}
          aria-busy={loading}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          {loading ? (
            <Loader2 className="motion-safe:animate-spin" aria-hidden />
          ) : (
            <Download aria-hidden />
          )}
          {loading ? t.preparing : t.export}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-auto min-w-44">
          {/* Here, not on the content: Radix menus take no `dir` there. */}
          <div dir={dir}>
            <DropdownMenuItem disabled={loading} onClick={() => void run("csv")}>
              <FileDown aria-hidden />
              {t.csv}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={loading} onClick={() => void run("print")}>
              <Printer aria-hidden />
              {t.print}
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <div role="status" className="text-xs text-muted-foreground empty:hidden">
        {loading ? t.preparing : note && !note.error ? note.text : null}
      </div>
      {note?.error && (
        <div role="alert" className="text-xs text-destructive">
          {note.text}
        </div>
      )}
    </div>
  )
}
