import type { AssignmentStrings } from "./dictionary"
import { formatNumber, safeHref, type WorkFile } from "./logic"

export type Shared = { lang: string; t: AssignmentStrings }

/** A file by name, linked only when its address is safe to follow. */
export function FileName({ file, lang }: { file: WorkFile; lang: string }) {
  const href = safeHref(file.url)
  const size = `${formatNumber(Math.ceil(file.size / 1000), lang)} ${lang === "ar" ? "ك.ب" : "KB"}`
  return (
    <span data-slot="assignments-file" className="flex min-w-0 items-baseline gap-2 text-sm">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className="truncate underline underline-offset-2">
          <bdi>{file.name}</bdi>
        </a>
      ) : (
        <bdi className="truncate">{file.name}</bdi>
      )}
      <span className="shrink-0 text-xs text-muted-foreground">{size}</span>
    </span>
  )
}
