import * as React from "react"

import { cn } from "@/lib/utils"

import { safeImage, segments } from "./text"
import type { BookBlock, Highlight } from "./types"

export type Hit = { start: number; end: number; item?: number }

type Props = { block: BookBlock; highlights: Highlight[]; hits: Hit[] }

/** One block of the book. Text is only ever given to React as text. */
export const BlockView = React.memo(function BlockView({ block, highlights, hits }: Props) {
  const marked = (text: string, item?: number) => (
    <span data-text={block.id} data-item={item}>
      {segments(text, [
        ...highlights.filter((h) => h.item === item).map((h) => ({ start: h.start, end: h.end, hit: false })),
        ...hits.filter((h) => h.item === item).map((h) => ({ start: h.start, end: h.end, hit: true })),
      ]).map((piece) => {
        if (!piece.in.length) return piece.text
        const hit = piece.in.some((r) => r.hit)
        return (
          <mark
            key={piece.start}
            data-mark={hit ? "hit" : "highlight"}
            className={cn("text-foreground rounded-xs", hit ? "bg-primary/25 ring-primary ring-1" : "bg-chart-4/35")}
          >
            {piece.text}
          </mark>
        )
      })}
    </span>
  )

  switch (block.type) {
    case "heading":
      return (
        <div role="heading" aria-level={3} className="pt-3 text-[1.3em] leading-snug font-bold">
          {marked(block.text)}
        </div>
      )
    case "paragraph":
      return <div>{marked(block.text)}</div>
    case "quote":
      return (
        <blockquote className="border-border text-muted-foreground m-0 border-s-4 ps-4">
          {marked(block.text)}
          {block.cite ? <cite className="mt-1 block text-[0.85em]">{block.cite}</cite> : null}
        </blockquote>
      )
    case "list": {
      const List = block.ordered ? "ol" : "ul"
      return (
        <List className={cn("m-0 space-y-1 p-0 ps-6", block.ordered ? "list-decimal" : "list-disc")}>
          {block.items.map((item, i) => (
            <li key={i} className="m-0">
              {marked(item, i)}
            </li>
          ))}
        </List>
      )
    }
    case "image": {
      const src = safeImage(block.src)
      return (
        <figure className="m-0 space-y-2">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={block.alt} className="mx-auto h-auto max-w-full rounded-md" />
          ) : (
            <div className="bg-muted rounded-md p-4 text-center">{block.alt}</div>
          )}
          {block.caption ? <figcaption className="text-muted-foreground text-center text-[0.85em]">{marked(block.caption)}</figcaption> : null}
        </figure>
      )
    }
    case "footnote":
      return (
        <div role="note" className="border-border text-muted-foreground flex gap-2 border-t pt-2 text-[0.85em]">
          {block.marker ? <sup>{block.marker}</sup> : null}
          <div className="min-w-0 flex-1">{marked(block.text)}</div>
        </div>
      )
  }
})
