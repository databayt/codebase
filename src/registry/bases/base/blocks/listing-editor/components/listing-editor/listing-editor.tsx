"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { CircleCheck, TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { LISTING_DICTIONARY, type ListingLang, type ListingStrings } from "./dictionary"
import { Amenities, Basics, Place, Price, Rooms, Rules } from "./fields"
import {
  currencyDigits,
  formatMoney,
  SECTION_OF,
  SECTIONS,
  type Section,
} from "./logic"
import { Photos } from "./photos"
import type { Choice, FieldId, ListingData, UploadResult } from "./types"
import { useListingEditor, type UseListingEditorOptions } from "./use-listing-editor"
import { usePhotoUploads } from "./use-photo-uploads"

export type ListingEditorProps = Omit<UseListingEditorOptions, "types"> & {
  /** ISO 4217 code of the price. */
  currency: string
  types: Choice[]
  amenities: Choice[]
  upload: (file: File) => Promise<UploadResult>
  maxPhotos?: number
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ListingLang
  strings?: Partial<ListingStrings>
  className?: string
}

export function ListingEditor(props: ListingEditorProps) {
  const { currency, types, amenities, maxPhotos = 30 } = props
  const params = useParams<{ lang?: string }>()
  const lang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...LISTING_DICTIONARY[lang], ...props.strings }
  const editor = useListingEditor(props, currencyDigits(currency))
  const { form, data, errors, edit, busy, dirty, missing, conflict, status, epoch } = editor
  const uploads = usePhotoUploads({
    epoch,
    upload: props.upload,
    onUploaded: (photo) => editor.edit((now) => ({ photos: [...now.photos, photo] })),
  })

  const [place, setPlace] = React.useState<{ epoch: number; section: Section }>({
    epoch: 0,
    section: "basics",
  })
  const [nudge, setNudge] = React.useState(0)
  const section = place.epoch === epoch ? place.section : "basics"
  const root = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const notice = React.useRef<HTMLDivElement>(null)
  /** Where the focus goes after the next render. */
  const want = React.useRef<FieldId | "heading" | "notice" | null>(null)

  React.useEffect(() => {
    const target = want.current
    if (!target) return
    want.current = null
    if (target === "heading") heading.current?.focus()
    else if (target === "notice") notice.current?.focus()
    else root.current?.querySelector<HTMLElement>(`[data-field="${target}"]`)?.focus()
  })

  const unsaved = dirty || uploads.pending.length > 0
  React.useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  function go(next: Section, focus: FieldId | "heading" | null = "heading") {
    want.current = focus
    setPlace({ epoch, section: next })
  }

  const goToField = (field: FieldId | undefined) => field && SECTION_OF[field] && go(SECTION_OF[field], field)

  const published = status === "published"

  /** Goes to a refused field, unless the user has gone on to something else meanwhile. */
  async function follow(answer: Promise<FieldId | undefined>) {
    const from = document.activeElement
    const field = await answer
    const now = document.activeElement
    if (now === from || !now || now === document.body) goToField(field)
  }

  const save = () => follow(editor.save(t.problems))
  const changeStatus = () => follow(editor.setStatus(published ? "unpublish" : "publish"))

  function resolve(keep: boolean) {
    want.current = "notice"
    if (keep) editor.keepMine()
    else editor.takeTheirs()
  }

  const shared = { form, t, errors, edit }
  const index = SECTIONS.indexOf(section)
  const blocked = conflict || !editor.id || dirty || (!published && missing.length > 0)
  const reason = conflict ? t.conflictTitle : !editor.id || dirty ? t.saveFirst : t.missingTitle
  // Said only while the badge agrees.
  const noticeText = {
    saved: t.saved,
    published: status === "published" ? t.nowPublished : "",
    unpublished: status === "draft" ? t.nowDraft : "",
    merged: t.merged,
    "": "",
  }[editor.notice]

  const shownValue = (key: FieldId) => {
    const value: ListingData[FieldId] = data[key]
    if (key === "type") return types.find((x) => x.id === value)?.label ?? ""
    if (key === "amenities") {
      return amenities.filter((x) => data.amenities.includes(x.id)).map((x) => x.label).join(lang === "ar" ? "، " : ", ")
    }
    if (key === "photos") return String(data.photos.length)
    if (key === "price") return data.price === null ? "" : formatMoney(data.price, currency, lang)
    if (typeof value === "boolean") return value ? t.yes : t.no
    return String(value ?? "")
  }

  return (
    <div
      ref={root}
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-slot="listing-editor"
      className={cn("mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 text-start text-foreground", props.className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 text-xl font-bold break-words" dir="auto">
          {data.title || (editor.id ? t.untitled : t.newListing)}
        </div>
        <span data-status className="rounded-full border px-3 py-1 text-xs font-medium">
          {published ? t.published : t.draft}
        </span>
      </div>

      <nav aria-label={t.sectionsLabel} className="flex flex-wrap gap-1">
        {SECTIONS.map((item) => (
          <button
            key={item}
            type="button"
            data-section={item}
            aria-current={item === section ? "step" : undefined}
            onClick={() => go(item, null)}
            className="min-h-10 rounded-full border px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground"
          >
            {t.sections[item]}
          </button>
        ))}
      </nav>

      {conflict && (
        <div role="alert" data-conflict className="rounded-xl border border-destructive/50 p-4">
          <div className="flex items-center gap-2 font-semibold">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {t.conflictTitle}
          </div>
          <div className="my-2 text-sm text-muted-foreground">{t.conflictText}</div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11" onClick={() => resolve(true)}>
              {t.keepMine}
            </Button>
            <Button type="button" variant="outline" className="h-11" onClick={() => resolve(false)}>
              {t.useTheirs}
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4">
        <h2
          ref={heading}
          tabIndex={-1}
          className="m-0 rounded-sm text-lg font-bold text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t.sections[section]}
        </h2>
        {section === "basics" && <Basics {...shared} types={types} />}
        {section === "place" && <Place {...shared} />}
        {section === "rooms" && <Rooms {...shared} />}
        {section === "amenities" && <Amenities {...shared} amenities={amenities} />}
        {section === "photos" && <Photos {...shared} uploads={uploads} maxPhotos={maxPhotos} />}
        {section === "price" && <Price {...shared} data={data} currency={currency} lang={lang} />}
        {section === "rules" && <Rules {...shared} />}
        {section === "review" && (
          <>
            {missing.length ? (
              <div data-missing>
                <div className="mb-1 text-sm font-semibold">{t.missingTitle}</div>
                <div className="flex flex-wrap gap-2">
                  {missing.map((field) => (
                    <Button key={field} type="button" variant="outline" className="h-10" data-go={field} onClick={() => goToField(field)}>
                      {t.fields[field]}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm">
                <CircleCheck className="size-4 text-primary" aria-hidden />
                {t.nothingMissing}
              </div>
            )}
            <dl className="m-0 grid gap-x-4 sm:grid-cols-2">
              {(Object.keys(SECTION_OF) as FieldId[]).map((key) => (
                <div key={key} className="border-b py-2">
                  <dt className="text-xs text-muted-foreground">{t.fields[key]}</dt>
                  <dd className="m-0 text-sm break-words" dir="auto">
                    {shownValue(key) || t.empty}
                  </dd>
                  {errors[key] && (
                    <dd role="alert" className="m-0 text-xs text-destructive">
                      {errors[key]}
                    </dd>
                  )}
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center gap-3">
              {/* Kept focusable while blocked, with the reason beside it. */}
              <Button
                type="button"
                data-publish
                className="h-11 px-6 aria-disabled:opacity-50"
                aria-disabled={!!blocked || !!busy}
                onClick={() => {
                  // Refused out loud: the reason beside the button is announced.
                  if (blocked) setNudge((n) => n + 1)
                  else void changeStatus()
                }}
              >
                {busy === "publish" ? t.publishing : busy === "unpublish" ? t.unpublishing : published ? t.unpublish : t.publish}
              </Button>
              {blocked && (
                <span key={nudge} data-reason role={nudge ? "alert" : undefined} className="text-sm text-muted-foreground">
                  {reason}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      <div
        ref={notice}
        tabIndex={-1}
        className="rounded-sm text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {editor.failure && !conflict && (
          <div role="alert" className="text-destructive">
            {editor.failure === "failed" ? t.failed : editor.failure}
          </div>
        )}
        <div role="status">{noticeText}</div>
        {editor.both.length > 0 && (
          <div role="status">
            {t.bothChanged.replace("{fields}", () => editor.both.map((key) => t.fields[key]).join(" · "))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span data-dirty={dirty} className="text-sm text-muted-foreground">
          {dirty ? t.unsaved : t.allSaved}
        </span>
        <div className="ms-auto flex flex-wrap gap-2">
          {/* The ends stay in place so that the focus is never dropped. */}
          <Button type="button" variant="ghost" className="h-11 aria-disabled:opacity-40" aria-disabled={index === 0} onClick={() => index > 0 && go(SECTIONS[index - 1])}>
            {t.previous}
          </Button>
          <Button type="button" variant="outline" className="h-11 aria-disabled:opacity-40" aria-disabled={index === SECTIONS.length - 1} onClick={() => index < SECTIONS.length - 1 && go(SECTIONS[index + 1])}>
            {t.next}
          </Button>
          <Button type="button" data-save className="h-11 px-6 aria-disabled:opacity-50" aria-disabled={!!busy || conflict} onClick={save}>
            {busy === "save" ? t.saving : t.save}
          </Button>
        </div>
      </div>
    </div>
  )
}
