import * as React from "react"

import { safeImage, segments } from "./text"
import type { ArticleContent, Mark } from "./types"

/** Marked text as elements. Nothing is ever read as markup. */
export function Rich({ text, marks }: { text: string; marks: Mark[] }) {
  return segments(text, marks).map((part, i) => {
    let node: React.ReactNode = part.text
    if (part.italic) node = <em>{node}</em>
    if (part.bold) node = <strong>{node}</strong>
    if (part.href)
      node = (
        <a href={part.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
          {node}
        </a>
      )
    return <React.Fragment key={i}>{node}</React.Fragment>
  })
}

/** Each line of a list as its own item, keeping the marks that fall inside it. */
function lines(text: string, marks: Mark[]) {
  let start = 0
  return text.split("\n").map((line) => {
    const from = start
    start += line.length + 1
    const inside = marks
      .map((m) => ({ ...m, from: Math.max(m.from - from, 0), to: Math.min(m.to - from, line.length) }))
      .filter((m) => m.to > m.from)
    return { line, inside }
  })
}

export function ArticlePreview({ article, untitled }: { article: ArticleContent; untitled: string }) {
  const cover = article.cover && safeImage(article.cover.url)
  return (
    <article data-slot="article-preview" className="flex flex-col gap-3 break-words">
      <div role="heading" aria-level={1} className="text-3xl font-bold" dir="auto">
        {article.title || untitled}
      </div>
      {article.summary ? (
        <div dir="auto" className="text-lg text-muted-foreground">
          {article.summary}
        </div>
      ) : null}
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt={article.cover!.alt} className="max-h-96 w-full rounded-xl object-cover" />
      ) : null}
      {article.blocks.map((block) => {
        if (block.type === "divider") return <hr key={block.id} />
        if (block.type === "image") {
          const src = safeImage(block.url)
          return src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={block.id} src={src} alt={block.alt} className="w-full rounded-lg" />
          ) : null
        }
        if (block.type === "code")
          return (
            <pre key={block.id} dir="ltr" className="m-0 overflow-x-auto rounded-lg bg-muted p-3 text-start text-sm">
              <code>{block.text}</code>
            </pre>
          )
        if (!block.text) return null
        if (block.type === "list")
          return (
            <ul key={block.id} dir="auto" className="m-0 list-disc ps-6">
              {lines(block.text, block.marks).map(({ line, inside }, i) =>
                line.trim() ? (
                  <li key={i} className="m-0">
                    <Rich text={line} marks={inside} />
                  </li>
                ) : null
              )}
            </ul>
          )
        const rich = <Rich text={block.text} marks={block.marks} />
        return block.type === "heading" ? (
          <div key={block.id} role="heading" aria-level={2} dir="auto" className="mt-2 text-2xl font-semibold">
            {rich}
          </div>
        ) : block.type === "quote" ? (
          <blockquote key={block.id} dir="auto" className="m-0 border-s-4 ps-4 whitespace-pre-wrap italic">
            {rich}
          </blockquote>
        ) : (
          <p key={block.id} dir="auto" className="m-0 whitespace-pre-wrap">
            {rich}
          </p>
        )
      })}
    </article>
  )
}
