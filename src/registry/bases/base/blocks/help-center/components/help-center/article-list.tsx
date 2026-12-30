import { ChevronRight } from "lucide-react"

import type { Article } from "./types"

export function ArticleList({ articles, onOpen }: { articles: Article[]; onOpen: (id: string) => void }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {articles.map((article) => (
        <li key={article.id} className="m-0">
          <button
            type="button"
            onClick={() => onOpen(article.id)}
            className="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-start outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{article.title}</span>
              <span className="block text-xs text-muted-foreground">{article.summary}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  )
}
