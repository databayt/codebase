"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { PROFILE_DICTIONARY, type ProfileLang, type ProfileStrings } from "./dictionary"
import { completeness, isEmpty, sameContent, visibleTo } from "./logic"
import { PartEditor } from "./part-editor"
import { fill, HeaderView, SectionView } from "./part-view"
import type { Header, Part, Profile, SaveRequest, SaveResult, Section, UploadRequest, UploadResult, Viewer } from "./types"
import { useProfile } from "./use-profile"

export type ProfilePageProps = {
  /** Only what this viewer may see: the server must leave the rest out. */
  profile: Profile
  viewer: Viewer
  onSave?: (request: SaveRequest) => Promise<SaveResult>
  onUpload?: (request: UploadRequest) => Promise<UploadResult>
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ProfileLang
  strings?: Partial<ProfileStrings>
  className?: string
}

export function ProfilePage(props: ProfilePageProps) {
  // A refusal that arrives after the screen moved on to another profile is still said.
  const [late, setLate] = React.useState("")
  const [shown, setShown] = React.useState(props.profile.id)
  if (shown !== props.profile.id) {
    setShown(props.profile.id)
    setLate("")
  }
  return <Page key={props.profile.id} {...props} late={late} onLate={setLate} />
}

function Page({ profile, viewer, onSave, onUpload, lang, strings, className, late, onLate }: ProfilePageProps & { late: string; onLate: (text: string) => void }) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...PROFILE_DICTIONARY[locale], ...strings }
  const store = useProfile(profile, onSave, onUpload)
  const [preview, setPreview] = React.useState<Viewer>("owner")
  const [notice, setNotice] = React.useState("")

  const owner = viewer === "owner" && !!onSave
  const as: Viewer = viewer === "owner" ? preview : viewer
  const editing = owner && as === "owner"
  const header = store.parts[0] as Header
  const sections = (store.parts.slice(1) as Section[]).filter((s) => as === "owner" || (visibleTo(s.visibility, as) && !isEmpty(s)))
  const nameOf = (part: Part) => (part.kind === "header" ? t.header : part.title)

  const root = React.useRef<HTMLDivElement>(null)
  const wanted = React.useRef("")
  const held = React.useRef<{ element: Element; part: string } | null>(null)
  React.useEffect(() => {
    let target = wanted.current
    wanted.current = ""
    // A control that left the page took the focus with it: keep it in the same part.
    const was = held.current
    if (!target && was && !was.element.isConnected && document.activeElement === document.body) {
      target = `[data-part="${CSS.escape(was.part)}"]`
      held.current = null
    }
    if (target) root.current?.querySelector<HTMLElement>(target)?.focus()
  })

  const unsaved = store.parts.some((part) => {
    const draft = store.drafts[part.id]
    return store.busy[part.id] || (!!draft && (!!draft.upload || !sameContent(draft.value, part)))
  })
  React.useEffect(() => {
    if (!unsaved) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [unsaved])

  const editButton = (id: string) => `[data-edit="${CSS.escape(id)}"]`

  function edit(part: Part) {
    setNotice("")
    wanted.current = `[data-part="${CSS.escape(part.id)}"] :is(input:not([type=file]), textarea, select)`
    store.edit(part)
  }

  async function save(part: Part) {
    setNotice("")
    onLate("")
    const outcome = await store.save(part.id)
    if (!outcome) return
    if (outcome.gone) {
      if (outcome.type === "lost") onLate(fill(t.noAnswer, { what: nameOf(part) }))
      else if (outcome.type !== "done") onLate(`${fill(t.late, { what: nameOf(part) })} ${outcome.type === "refused" ? (outcome.error ?? "") : ""}`)
      return
    }
    if (outcome.type !== "done") return
    setNotice(fill(t.saved, { what: nameOf(part) }))
    // Somebody who has moved on to another field stays there.
    const active = document.activeElement
    if (active === document.body || root.current?.querySelector(`[data-part="${CSS.escape(part.id)}"]`)?.contains(active)) wanted.current = editButton(part.id)
  }

  function cancel(part: Part) {
    const draft = store.drafts[part.id]
    if (!draft) return
    if (!draft.confirm && (draft.upload || !sameContent(draft.value, part))) return store.askDiscard(part.id)
    wanted.current = editButton(part.id)
    store.close(part.id)
  }

  const filled = editing ? completeness({ id: profile.id, header, sections: store.parts.slice(1) as Section[] }) : null
  const filledText = filled ? fill(t.filled, { done: filled.done, total: filled.total }) : ""
  const nextName = filled?.next ? (filled.next.name === "photo" || filled.next.name === "headline" || filled.next.name === "links" ? t[filled.next.name] : filled.next.name) : ""

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="profile-page"
      onFocusCapture={(event) => {
        const element = event.target as Element
        held.current = { element, part: element.closest("[data-part]")?.getAttribute("data-part") ?? "" }
      }}
      className={cn("flex w-full flex-col gap-3 p-4 text-start text-foreground", className)}
    >
      {owner ? (
        <div role="group" aria-label={t.view} className="flex flex-wrap gap-1">
          {([["owner", t.me], ["member", t.asMembers], ["public", t.asPublic]] as const).map(([value, label]) => (
            <Button key={value} type="button" variant={preview === value ? "secondary" : "ghost"} className="h-11" data-view={value} aria-pressed={preview === value} onClick={() => setPreview(value)}>
              {label}
            </Button>
          ))}
        </div>
      ) : null}
      {filled && filled.done < filled.total ? (
        <div data-slot="profile-hint" className="flex flex-col gap-1 text-sm">
          <div>
            {filledText} {fill(t.next, { what: nextName })}
          </div>
          <progress className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary" max={filled.total} value={filled.done} aria-label={filledText} />
        </div>
      ) : null}
      <div role="status" data-slot="profile-notice" className={notice ? "text-sm font-medium" : "sr-only"}>{notice}</div>
      {late ? <div role="alert" data-slot="profile-late" className="rounded-lg border-2 border-destructive p-3 text-sm font-medium">{late}</div> : null}

      {[header, ...sections].map((part) => {
        const draft = editing ? store.drafts[part.id] : undefined
        const editButtonShown = editing && !draft
        return (
          <div key={part.id} data-part={part.id} data-slot={part.kind === "header" ? "profile-header" : "profile-section"} tabIndex={-1} className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {part.kind === "header" ? (
              draft ? null : <HeaderView header={part} viewer={as} t={t} />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div role="heading" aria-level={2} className="min-w-0 flex-1 text-lg font-semibold break-words">
                  <bdi>{part.title}</bdi>
                </div>
                {editing ? <span data-slot="profile-visibility" className="rounded-full border px-2 py-0.5 text-xs font-medium">{t[part.visibility]}</span> : null}
              </div>
            )}
            {draft ? (
              <PartEditor
                draft={draft}
                newer={store.newer(part.id)}
                busy={!!store.busy[part.id]}
                problem={store.problems[part.id]}
                canUpload={!!onUpload}
                t={t}
                onChange={(value) => store.change(part.id, value)}
                onSave={() => void save(part)}
                onCancel={() => cancel(part)}
                onRebase={(keep) => store.rebase(part, keep)}
                onUpload={(file) => void store.upload(part.id, file)}
                onDropUpload={() => store.dropUpload(part.id)}
              />
            ) : part.kind === "header" ? null : isEmpty(part) ? (
              <div className="text-sm text-muted-foreground">{t.empty}</div>
            ) : (
              <SectionView section={part} t={t} />
            )}
            {editButtonShown ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {part.kind === "header" && part.links.length ? <span data-slot="profile-visibility" className="text-xs text-muted-foreground">{t.linksVisibility}: {t[part.linksVisibility]}</span> : null}
                <Button type="button" variant="outline" className="h-11" data-edit={part.id} aria-label={fill(t.editWhat, { what: nameOf(part) })} onClick={() => edit(part)}>
                  {t.edit}
                </Button>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
