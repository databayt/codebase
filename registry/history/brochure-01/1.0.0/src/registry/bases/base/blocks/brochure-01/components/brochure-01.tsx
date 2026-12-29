"use client"

import * as React from "react"
import { PrinterIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Brochure01Inside,
  Brochure01Outside,
} from "@/registry/bases/base/blocks/brochure-01/components/brochure-01-sheets"

type Item = { title: string; body: string }

export type Brochure01Dictionary = {
  title: string
  hint: string
  print: string
  outside: string
  inside: string
  impact: { title: string; items: string[] }
  vision: Item
  partner: { title: string; body: string; areasTitle: string; areas: string[] }
  connect: { title: string; lines: string[]; scan: string }
  cover: {
    name: string
    badge: string
    headline: string
    accent: string
    kind: string
  }
  story: {
    title: string
    accent: string
    paragraphs: string[]
    quote: string
  }
  response: { title: string; accent: string; items: Item[] }
  offers: { title: string; accent: string; lead: string; items: Item[] }
}

// Drop everything that is not the sheets or one of their ancestors, then
// unwind the ancestors' layout so each sheet lands on exactly one page.
const printCss = `
@media print {
  @page { size: A4 landscape; margin: 0; }
  body :not(:has([data-brochure])):not([data-brochure]):not([data-brochure] *) { display: none !important; }
  body, body :has([data-brochure]), [data-brochure] {
    display: block !important; margin: 0 !important; padding: 0 !important; border: 0 !important;
    width: auto !important; max-width: none !important; height: auto !important; min-height: 0 !important;
    overflow: visible !important; transform: none !important;
  }
  /* Paper is white, whatever the screen theme. */
  .dark [data-brochure] {
    --background: #fff; --foreground: #0a0a0a; --card: #fff; --card-foreground: #0a0a0a;
    --muted: #f5f5f5; --muted-foreground: #525252; --border: #e5e5e5;
    color: #0a0a0a;
  }
  [data-brochure] * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  [data-brochure-sheet] { zoom: 1 !important; margin: 0 !important; break-inside: avoid; }
  [data-brochure-sheet] + [data-brochure-sheet] { break-before: page; }
}
`

/** A4 landscape width in CSS pixels. */
const SHEET_PX = (297 / 25.4) * 96

/** Two-sheet tri-fold brochure: scaled to its container on screen, A4 in print. */
export function Brochure01({
  dictionary,
  lang,
  className,
  onPrint = () => window.print(),
}: {
  dictionary: Brochure01Dictionary
  lang: "en" | "ar"
  className?: string
  onPrint?: () => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [scale, setScale] = React.useState(1)

  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / SHEET_PX))
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn("w-full px-4 py-8", className)}
    >
      <style>{printCss}</style>
      <header className="mx-auto mb-8 flex max-w-[297mm] flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold">
            {dictionary.title}
          </h1>
          <p className="text-sm text-muted-foreground">{dictionary.hint}</p>
        </div>
        <Button className="h-11 px-5" onClick={onPrint}>
          <PrinterIcon data-icon="inline-start" />
          {dictionary.print}
        </Button>
      </header>
      <div
        ref={ref}
        data-brochure=""
        className="@container mx-auto flex max-w-[297mm] flex-col gap-8"
      >
        <Brochure01Outside dictionary={dictionary} scale={scale} />
        <Brochure01Inside dictionary={dictionary} scale={scale} />
      </div>
    </div>
  )
}
