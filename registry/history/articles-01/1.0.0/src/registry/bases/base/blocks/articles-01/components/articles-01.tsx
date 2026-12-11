import { cn } from "@/lib/utils"
import {
  ArticleCard,
  ArticleRow,
  type ArticleItem,
} from "@/registry/bases/base/blocks/articles-01/components/articles-01-card"

export type ArticlesDictionary = {
  eyebrow?: string
  title: string
  description: string
  featured: ArticleItem[]
  recent: { title: string; items: ArticleItem[] }
}

/**
 * Read-only article section: a grid of featured articles and a list of
 * recent ones. Data comes from the dictionary or your own props.
 */
export function Articles({
  dictionary,
  lang,
  className,
}: {
  dictionary: ArticlesDictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"

  return (
    <section
      dir={dir}
      className={cn("mx-auto w-full max-w-6xl px-4 py-12 md:py-20", className)}
    >
      <header className="mb-8 flex flex-col items-center gap-2 text-center">
        {dictionary.eyebrow && (
          <p className="text-sm font-medium text-muted-foreground">
            {dictionary.eyebrow}
          </p>
        )}
        <h2 className="font-heading text-3xl font-bold text-balance md:text-5xl">
          {dictionary.title}
        </h2>
        <p className="max-w-prose text-base text-muted-foreground md:text-lg">
          {dictionary.description}
        </p>
      </header>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {dictionary.featured.map((article) => (
          <li key={article.href}>
            <ArticleCard article={article} />
          </li>
        ))}
      </ul>

      <div className="mt-14 flex flex-col gap-4">
        <h3 className="text-xl font-semibold">{dictionary.recent.title}</h3>
        <ul className="flex flex-col gap-3">
          {dictionary.recent.items.map((article) => (
            <li key={article.href}>
              <ArticleRow article={article} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
