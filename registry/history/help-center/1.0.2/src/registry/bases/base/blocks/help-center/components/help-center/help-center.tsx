"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, Mail } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { ArticleList } from "./article-list"
import { ArticleView, useFeedback } from "./article-view"
import { ContactForm, useContact } from "./contact-form"
import { HELP_CENTER_DICTIONARY, type HelpLang, type HelpStrings } from "./dictionary"
import { related, searchArticles } from "./logic"
import type { Article, Category, ContactMessage, ContactTopic, Feedback, Result } from "./types"

export type HelpCenterProps = {
  categories: Category[]
  articles: Article[]
  /** Controls the open article, so the app can keep it in the address. */
  articleId?: string | null
  onArticleChange?: (id: string | null) => void
  sendFeedback?: (feedback: Feedback) => Promise<Result>
  sendContact?: (message: ContactMessage) => Promise<Result>
  topics?: ContactTopic[]
  lang?: HelpLang
  strings?: Partial<HelpStrings>
  className?: string
}

type View = { name: "home" } | { name: "category"; id: string } | { name: "contact" }

export function HelpCenter({
  categories,
  articles,
  articleId,
  onArticleChange,
  sendFeedback,
  sendContact,
  topics = [],
  lang,
  strings,
  className,
}: HelpCenterProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...HELP_CENTER_DICTIONARY[locale], ...strings }
  const [view, setView] = React.useState<View>({ name: "home" })
  const [own, setOwn] = React.useState<string | null>(null)
  const [query, setQuery] = React.useState("")
  const open = articleId !== undefined ? articleId : own
  const article = articles.find((a) => a.id === open)
  const feedback = useFeedback(sendFeedback)
  const contact = useContact(t, sendContact)

  const heading = React.useRef<HTMLDivElement>(null)
  // Focus moves to the new heading after the reader moves, never on page load.
  const screen = open ? `a:${open}` : view.name === "category" ? `c:${view.id}` : view.name
  const shown = React.useRef(screen)
  React.useEffect(() => {
    if (shown.current !== screen) heading.current?.focus()
    shown.current = screen
  }, [screen])

  function show(id: string | null) {
    setOwn(id)
    onArticleChange?.(id)
  }
  function go(next: View) {
    setView(next)
    if (open) show(null)
  }

  const results = query.trim() ? searchArticles(articles, query) : null
  const category = view.name === "category" ? categories.find((c) => c.id === view.id) : undefined
  const home = !open && (view.name === "home" || (view.name === "category" && !category))
  const inCategory = category ? articles.filter((a) => a.categoryId === category.id) : []
  const title = open
    ? (article?.title ?? t.missing)
    : view.name === "contact"
      ? t.contact
      : (category?.title ?? t.title)

  return (
    <div dir={locale === "ar" ? "rtl" : "ltr"} data-slot="help-center" role="group" aria-label={t.label} className={cn("flex w-full flex-col gap-4 text-start", className)}>
      {!home && (
        <div className="flex flex-wrap items-center gap-1">
          {open && view.name !== "home" && (
            <Button variant="ghost" size="sm" onClick={() => show(null)}>
              <ArrowLeft className="rtl:rotate-180" />
              {t.back}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => go({ name: "home" })}>
            {t.home}
          </Button>
        </div>
      )}
      <div ref={heading} tabIndex={-1} role="heading" aria-level={2} className={cn("text-2xl font-semibold tracking-tight outline-none", home && "text-center")}>
        {title}
      </div>
      {article && <div className="-mt-2 text-sm text-muted-foreground">{article.summary}</div>}

      {open ? (
        article && (
          <ArticleView article={article} others={related(articles, article)} t={t} feedback={feedback} onOpen={show} />
        )
      ) : view.name === "contact" ? (
        <ContactForm t={t} form={contact} topics={topics} articles={articles} onOpen={show} />
      ) : category ? (
        <>
          {category.description && <div className="-mt-2 text-sm text-muted-foreground">{category.description}</div>}
          {inCategory.length ? (
            <ArticleList articles={inCategory} onOpen={show} />
          ) : (
            <div className="text-sm text-muted-foreground">{t.emptyCategory}</div>
          )}
        </>
      ) : (
        <>
          <Input type="search" value={query} maxLength={200} aria-label={t.search} placeholder={t.search} onChange={(e) => setQuery(e.target.value)} />
          <div role="status" className={cn("text-sm text-muted-foreground", !results && "sr-only")}>
            {results && (results.length ? t.results.replace("{n}", String(results.length)) : t.noResults)}
          </div>
          {results ? (
            <ArticleList articles={results} onOpen={show} />
          ) : (
            <ul aria-label={t.categories} className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
              {categories.map((c) => (
                <li key={c.id} className="m-0">
                  <button type="button" onClick={() => go({ name: "category", id: c.id })} className="flex h-full w-full flex-col gap-1 rounded-xl border bg-card p-4 text-start outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50">
                    <span className="font-medium">{c.title}</span>
                    {c.description && <span className="text-sm text-muted-foreground">{c.description}</span>}
                    <span className="mt-auto pt-1 text-xs text-muted-foreground">
                      {t.count.replace("{n}", String(articles.filter((a) => a.categoryId === c.id).length))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {sendContact && (open || view.name !== "contact") && (
        <Button variant="outline" className="self-center" onClick={() => go({ name: "contact" })}>
          <Mail />
          {t.contact}
        </Button>
      )}
    </div>
  )
}
