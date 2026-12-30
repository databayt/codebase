import type { ResourceQuery } from "./types"

const positive = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : fallback

/** A query from any source (an address bar, say) made whole and safe to use. */
export function toQuery(input: Partial<ResourceQuery> = {}, pageSize = 10): ResourceQuery {
  const filters: Record<string, string> = {}
  for (const key of Object.keys(input.filters ?? {}).sort()) {
    const value = input.filters![key]
    if (typeof value === "string" && value) filters[key] = value
  }
  const sort = input.sort
  return {
    search: typeof input.search === "string" ? input.search.trim() : "",
    filters,
    sort: sort?.id ? { id: sort.id, direction: sort.direction === "desc" ? "desc" : "asc" } : null,
    page: positive(input.page, 1),
    pageSize: positive(input.pageSize, pageSize),
    cursor: typeof input.cursor === "string" ? input.cursor : null,
  }
}

/** What decides which rows match: a selection only holds inside one of these. */
export const scopeOf = (query: ResourceQuery) => JSON.stringify([query.search, query.filters])

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all))

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}
