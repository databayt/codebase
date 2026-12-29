"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Articles02Row,
  type Articles02Item,
} from "@/registry/bases/base/blocks/articles-02/components/articles-02-cards"

/** Two-column rows that reveal one page at a time. */
export function Articles02List({
  items,
  loadMore,
  pageSize = 4,
}: {
  items: Articles02Item[]
  loadMore: string
  pageSize?: number
}) {
  const [count, setCount] = React.useState(pageSize)

  return (
    <div className="flex flex-col items-center gap-10">
      <ul className="grid w-full grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
        {items.slice(0, count).map((item) => (
          <li key={item.href}>
            <Articles02Row item={item} />
          </li>
        ))}
      </ul>
      {count < items.length && (
        <Button
          variant="outline"
          className="h-11 min-w-32 px-8 text-base"
          onClick={() => setCount((current) => current + pageSize)}
        >
          {loadMore}
        </Button>
      )}
    </div>
  )
}
