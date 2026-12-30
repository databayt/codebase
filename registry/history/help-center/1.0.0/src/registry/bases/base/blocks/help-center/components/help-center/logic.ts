import type { Article, Result } from "./types"

/** A call that throws counts as a refusal. */
export async function settle(job: () => Promise<Result>): Promise<Result> {
  try {
    return await job()
  } catch {
    return { ok: false }
  }
}

/**
 * Lower case, without what people skip or swap when typing Arabic: short
 * vowels, the stretch mark, hamza seats, final ya and ta marbuta.
 */
export function fold(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
}

const PUNCTUATION = /[\s.,;:!?'"()[\]،؛؟«»]+/

/** The words of a query, the Arabic article taken off so both forms match. */
export function words(query: string) {
  return fold(query.slice(0, 200))
    .split(PUNCTUATION)
    .map((word) => (word.length > 3 && word.startsWith("ال") ? word.slice(2) : word))
    .filter(Boolean)
}

// A word found in the title says more than one found in the summary.
function weights(article: Article) {
  return [
    [fold(article.title), 3],
    [fold((article.keywords ?? []).join(" ")), 2],
    [fold(article.summary), 1],
  ] as const
}

function score(article: Article, terms: string[]) {
  const fields = weights(article)
  return terms.map((term) =>
    fields.reduce((sum, [text, weight]) => sum + (text.includes(term) ? weight : 0), 0)
  )
}

const ranked = (rows: { article: Article; total: number }[]) =>
  rows.sort((a, b) => b.total - a.total).map((row) => row.article)

/** Articles holding every word of the query, best first. */
export function searchArticles(articles: Article[], query: string) {
  const terms = words(query)
  if (!terms.length) return []
  return ranked(
    articles.flatMap((article) => {
      const each = score(article, terms)
      return each.every(Boolean) ? [{ article, total: each.reduce((a, b) => a + b, 0) }] : []
    })
  )
}

/** For a message being written: any telling word counts. */
export function suggestArticles(articles: Article[], text: string, limit = 3) {
  const terms = [...new Set(words(text))].filter((word) => word.length > 2).slice(0, 20)
  return ranked(
    articles.flatMap((article) => {
      const total = score(article, terms).reduce((a, b) => a + b, 0)
      // One passing word in a summary is noise.
      return total > 1 ? [{ article, total }] : []
    })
  ).slice(0, limit)
}

export function related(articles: Article[], article: Article, limit = 3) {
  if (article.related) {
    return article.related
      .flatMap((id) => articles.find((a) => a.id === id && a.id !== article.id) ?? [])
      .slice(0, limit)
  }
  return articles
    .filter((a) => a.categoryId === article.categoryId && a.id !== article.id)
    .slice(0, limit)
}

/** Web, mail and same-site addresses; anything else is not opened. */
export function safeHref(href: string): string | null {
  if (/[\u0000-\u001F\u200E\u200F\u202A-\u202E\u2066-\u2069\\]/.test(href)) return null
  if (href.startsWith("/") && !href.startsWith("//")) return href
  try {
    const url = new URL(href)
    return ["http", "https", "mailto"].includes(url.protocol.slice(0, -1)) ? url.href : null
  } catch {
    return null
  }
}

export function safeImage(src: string) {
  if (src.slice(0, 11).toLowerCase() === "data:image/" || src.startsWith("blob:")) return src
  const href = safeHref(src)
  return href && !href.startsWith("mailto:") ? href : null
}

export const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/
