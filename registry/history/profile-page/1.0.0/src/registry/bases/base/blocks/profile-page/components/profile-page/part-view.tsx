import * as React from "react"

import type { ProfileStrings } from "./dictionary"
import { safeHref, safeImage, visibleTo } from "./logic"
import type { Header, Section, Viewer } from "./types"

export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key) => String(values[key] ?? all))

export const linkClass = "inline-flex min-h-10 items-center underline underline-offset-4 break-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function Address({ url, label, t }: { url: string; label: string; t: ProfileStrings }) {
  const href = safeHref(url)
  if (href)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        <bdi>{label}</bdi>
      </a>
    )
  // Not a link, so show what was written, such as a phone number.
  return (
    <span className="break-all">
      <bdi>{label}</bdi>
      {label !== url && url ? <> · <bdi dir="ltr">{url}</bdi></> : null}
      {url.includes(":") ? <span className="text-muted-foreground"> ({t.blocked})</span> : null}
    </span>
  )
}

export function HeaderView({ header, viewer, t }: { header: Header; viewer: Viewer; t: ProfileStrings }) {
  const photo = header.photoUrl ? safeImage(header.photoUrl) : null
  return (
    <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-start sm:text-start">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={fill(t.photoOf, { name: header.name })} className="size-24 shrink-0 rounded-full object-cover" />
      ) : (
        <div aria-hidden className="flex size-24 shrink-0 items-center justify-center rounded-full bg-muted text-3xl font-semibold text-muted-foreground">
          {Array.from(header.name.trim())[0]}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div role="heading" aria-level={1} className="text-2xl font-semibold break-words">
          <bdi>{header.name}</bdi>
        </div>
        {header.headline ? <div dir="auto" className="break-words text-muted-foreground">{header.headline}</div> : null}
        {header.links.length && visibleTo(header.linksVisibility, viewer) ? (
          <ul aria-label={t.contact} className="m-0 flex list-none flex-wrap justify-center gap-x-4 p-0 text-sm sm:justify-start">
            {header.links.map((link) => (
              <li key={link.id} className="m-0 flex min-h-10 min-w-0 items-center">
                <Address url={link.url} label={link.label || link.url} t={t} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}

export function SectionView({ section, t }: { section: Section; t: ProfileStrings }) {
  if (section.kind === "text") return <div dir="auto" className="break-words whitespace-pre-wrap">{section.text}</div>
  if (section.kind === "tags")
    return (
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {section.tags.map((tag, i) => (
          <li key={i} className="m-0 max-w-full rounded-full border px-3 py-1 text-sm break-words">
            <bdi>{tag}</bdi>
          </li>
        ))}
      </ul>
    )
  if (section.kind === "files")
    return (
      <ul className="m-0 list-none p-0">
        {section.files.map((file) => (
          <li key={file.id} className="m-0">
            <Address url={file.url} label={file.name} t={t} />
          </li>
        ))}
      </ul>
    )
  return (
    <ol className="m-0 flex list-none flex-col gap-3 border-s-2 p-0 ps-3">
      {section.entries.map((entry) => (
        <li key={entry.id} className="m-0">
          <div className="font-medium break-words">
            <bdi>{entry.title}</bdi>
          </div>
          <div className="text-sm break-words text-muted-foreground">
            {[entry.place, entry.period].filter(Boolean).map((part, i) => (
              <React.Fragment key={i}>
                {i ? " · " : null}
                <bdi>{part}</bdi>
              </React.Fragment>
            ))}
          </div>
          {entry.text ? <div dir="auto" className="text-sm break-words whitespace-pre-wrap">{entry.text}</div> : null}
        </li>
      ))}
    </ol>
  )
}
