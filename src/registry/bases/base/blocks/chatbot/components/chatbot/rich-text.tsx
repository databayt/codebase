import * as React from "react"

import { parseBlocks, type Inline } from "./safe-text"

function inline(nodes: Inline[]): React.ReactNode {
  return nodes.map((node, i) => {
    if (node.type === "text") return <React.Fragment key={i}>{node.text}</React.Fragment>
    if (node.type === "bold") return <strong key={i}>{inline(node.content)}</strong>
    if (node.type === "code") {
      return (
        <code key={i} dir="ltr" className="rounded bg-background px-1 font-mono text-[0.85em]">
          {node.text}
        </code>
      )
    }
    return (
      <a
        key={i}
        href={node.href}
        // The full address shows on hover, whatever the label claims.
        title={node.href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="rounded underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <bdi>{node.content}</bdi>
      </a>
    )
  })
}

/** An answer as React elements. Nothing in it is ever read as HTML. */
export function RichText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2 wrap-anywhere">
      {parseBlocks(text).map((block, i) => {
        if (block.type === "code") {
          return (
            <pre
              key={i}
              dir="ltr"
              tabIndex={0}
              className="m-0 overflow-x-auto rounded-lg border bg-background p-3 text-start font-mono text-xs"
            >
              <code>{block.text}</code>
            </pre>
          )
        }
        if (block.type === "heading") {
          return (
            <div key={i} dir="auto" className="font-semibold">
              {inline(block.content)}
            </div>
          )
        }
        if (block.type === "list") {
          const items = block.items.map((item, n) => (
            <li key={n} className="m-0">
              {inline(item)}
            </li>
          ))
          return block.ordered ? (
            <ol key={i} dir="auto" start={block.start} className="m-0 flex list-decimal flex-col gap-1 ps-5">
              {items}
            </ol>
          ) : (
            <ul key={i} dir="auto" className="m-0 flex list-disc flex-col gap-1 ps-5">
              {items}
            </ul>
          )
        }
        return (
          <p key={i} dir="auto" className="m-0 text-inherit">
            {block.lines.map((line, n) => (
              <React.Fragment key={n}>
                {n > 0 && <br />}
                {inline(line)}
              </React.Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}
