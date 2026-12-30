"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { DangerZone } from "./danger-zone"
import { SETTINGS_DICTIONARY, type SettingsLang, type SettingsStrings } from "./dictionary"
import { SettingsFieldRow } from "./settings-field"
import type {
  DangerAction,
  SettingsSaveRequest,
  SettingsSaveResult,
  SettingsSection,
  SettingsValue,
} from "./types"
import { useSettings } from "./use-settings"

export type SettingsPageProps = {
  sections: SettingsSection[]
  /** The saved values, by field id. */
  values: Record<string, SettingsValue>
  save: (request: SettingsSaveRequest) => Promise<SettingsSaveResult>
  danger?: DangerAction[]
  /** The open section; `"danger"` is the danger zone, null the list on a phone. */
  section?: string | null
  onSectionChange?: (section: string | null) => void
  /** For guarding your own navigation. */
  onDirtyChange?: (dirty: boolean) => void
  /** Defaults to the `[lang]` route param, then English. */
  lang?: SettingsLang
  strings?: Partial<SettingsStrings>
  className?: string
}

export function SettingsPage({
  sections,
  values,
  save,
  danger = [],
  section,
  onSectionChange,
  onDirtyChange,
  lang,
  strings,
  className,
}: SettingsPageProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...SETTINGS_DICTIONARY[locale], ...strings }
  const settings = useSettings({
    fields: sections.flatMap((s) => s.fields),
    values,
    save,
    problems: t,
    failedText: t.failed,
  })
  const [own, setOwn] = React.useState<string | null>(null)
  const picked = section === undefined ? own : section
  const entries = [
    ...sections.map((s) => ({ id: s.id, title: s.title, description: s.description })),
    ...(danger.length ? [{ id: "danger", title: t.danger, description: t.dangerHint }] : []),
  ]
  const current = entries.find((e) => e.id === picked) ?? entries[0]
  const chosen = entries.some((e) => e.id === picked)
  const fields = sections.find((s) => s.id === current?.id)?.fields
  const root = React.useRef<HTMLDivElement>(null)
  const prefix = React.useId()

  const dirty = settings.changed.length > 0 || settings.uploading.size > 0
  const report = React.useRef(onDirtyChange)
  React.useEffect(() => {
    report.current = onDirtyChange
  })
  React.useEffect(() => {
    report.current?.(dirty)
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  function choose(id: string | null) {
    setOwn(id)
    onSectionChange?.(id)
  }

  // Waits for the render that shows the target.
  function focus(selector: string) {
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus())
  }

  async function submit() {
    const wrong = await settings.submit()
    if (wrong) {
      const home = sections.find((s) => s.fields.some((f) => f.id === wrong))
      if (home) choose(home.id)
      focus(`[data-field="${CSS.escape(wrong)}"] :is(input,textarea,select,button)`)
      return
    }
    // The bar, with the button that was pressed, may be gone.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        root.current?.querySelector<HTMLElement>("[data-heading]")?.focus()
      }
    })
  }

  const blocked = settings.uploading.size
    ? t.uploadWait
    : settings.conflicts.length
      ? t.conflictWait
      : ""

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="settings-page"
      className={cn("@container w-full text-start", className)}
    >
      <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label={t.sections} className={cn("flex-col gap-1 self-start", chosen ? "hidden @3xl:flex" : "flex")}>
          {entries.map((entry) => {
            const own = sections.find((s) => s.id === entry.id)?.fields ?? []
            const wrong = own.some((f) => settings.errors[f.id] || settings.conflicts.includes(f))
            const changed = own.some((f) => settings.changed.includes(f))
            return (
              <button
                key={entry.id}
                type="button"
                data-section={entry.id}
                aria-current={current?.id === entry.id ? "page" : undefined}
                onClick={() => {
                  choose(entry.id)
                  requestAnimationFrame(() => {
                    const nav = root.current?.querySelector("nav")
                    if (!nav?.offsetParent) focus("[data-heading]")
                  })
                }}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2 rounded-md border px-3 text-start text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 @3xl:border-transparent @3xl:aria-[current=page]:bg-muted",
                  entry.id === "danger" && "text-destructive"
                )}
              >
                <span className="min-w-0 flex-1 break-words">{entry.title}</span>
                {(wrong || changed) && (
                  <span data-mark={wrong ? "wrong" : "changed"} className={cn("size-2 shrink-0 rounded-full", wrong ? "bg-destructive" : "bg-primary")}>
                    <span className="sr-only">{wrong ? t.needsFix : t.hasChanges}</span>
                  </span>
                )}
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground @3xl:hidden rtl:rotate-180" />
              </button>
            )
          })}
        </nav>

        <div className={cn("min-w-0 flex-col gap-4", chosen ? "flex" : "hidden @3xl:flex")}>
          <Button
            type="button"
            variant="ghost"
            data-back
            className="self-start @3xl:hidden"
            onClick={() => {
              const from = current.id
              choose(null)
              focus(`[data-section="${CSS.escape(from)}"]`)
            }}
          >
            <ArrowLeft aria-hidden className="rtl:rotate-180" />
            {t.back}
          </Button>
          {current && (
            <div className="flex flex-col gap-1">
              <h2 tabIndex={-1} data-heading className="m-0 text-xl font-semibold tracking-normal text-foreground outline-none">
                {current.title}
              </h2>
              {current.description && <div className="text-sm text-muted-foreground">{current.description}</div>}
            </div>
          )}
          {fields && (
            <form
              key={current.id}
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                void submit()
              }}
              className="flex max-w-xl flex-col gap-5"
            >
              {fields.map((field, i) => (
                <SettingsFieldRow key={field.id} t={t} field={field} settings={settings} id={`${prefix}-${i}`} />
              ))}
              {/* So that Enter in a field saves. */}
              <input type="submit" hidden />
            </form>
          )}
          {danger.length > 0 && (
            // Kept in place, so that a running action is not forgotten.
            <div hidden={!!fields}>
              <DangerZone t={t} actions={danger} />
            </div>
          )}
        </div>
      </div>

      <div role="status" className="pt-3 text-sm empty:hidden">
        {settings.saved && !dirty ? t.saved : ""}
      </div>
      {(dirty || settings.saving) && (
        <div data-bar className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-lg border bg-background p-3 shadow-md">
          <div className="me-auto flex min-w-0 flex-col text-sm">
            <div role="status" className="font-medium">
              {t.unsaved.replace("{count}", String(settings.changed.length))}
            </div>
            {blocked && <div className="text-muted-foreground">{blocked}</div>}
            {settings.failure && (
              <div role="alert" className="text-destructive">
                {settings.failure}
              </div>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={settings.saving}
            onClick={() => {
              settings.discard()
              focus("[data-heading]")
            }}
          >
            {t.discard}
          </Button>
          <Button
            type="button"
            data-save
            disabled={!!blocked || !settings.changed.length}
            aria-disabled={settings.saving || !!blocked}
            onClick={() => void submit()}
          >
            {settings.saving ? t.saving : t.save}
          </Button>
        </div>
      )}
    </div>
  )
}
