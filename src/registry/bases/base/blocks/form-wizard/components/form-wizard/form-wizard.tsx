"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Check, CircleAlert, CircleCheck, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import {
  FORM_WIZARD_DICTIONARY,
  type FormWizardLang,
  type FormWizardStrings,
} from "./dictionary"
import { useFormWizard, type UseFormWizardOptions } from "./use-form-wizard"

export type FormWizardProps<T extends object> = UseFormWizardOptions<T> & {
  /** Defaults to the `[lang]` route param, then English. */
  lang?: FormWizardLang
  strings?: Partial<FormWizardStrings>
  /** Replaces the built-in "All done" panel. */
  done?: React.ReactNode
  className?: string
}

export function FormWizard<T extends object>({
  lang,
  strings,
  done,
  className,
  ...options
}: FormWizardProps<T>) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...FORM_WIZARD_DICTIONARY[locale], ...strings }
  const { steps } = options
  const wizard = useFormWizard(options)
  const { step, index, refused, status, failure, ready } = wizard
  const busy = status === "submitting"
  const finished = status === "done"

  const id = React.useId()
  const form = React.useRef<HTMLFormElement>(null)
  const heading = React.useRef<HTMLDivElement>(null)

  // Focus follows a move or a failure, but is never taken on page load.
  const moved = React.useRef(false)
  React.useEffect(() => {
    if (!ready) return
    if (moved.current) heading.current?.focus()
    moved.current = true
  }, [index, finished, failure, ready])

  React.useEffect(() => {
    if (refused) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()
  }, [refused])

  const position = t.position
    .replace("{n}", String(index + 1))
    .replace("{total}", String(steps.length))

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="form-wizard"
      className={cn("w-full text-start", className)}
    >
      {finished ? (
        <div ref={heading} tabIndex={-1} className="outline-none">
          {done ?? (
            <div className="flex flex-col items-center gap-2 rounded-xl border bg-card px-6 py-16 text-center">
              <CircleCheck className="mb-2 size-10 text-primary" aria-hidden />
              <div className="text-lg font-semibold">{t.doneTitle}</div>
              <div className="text-sm text-muted-foreground">{t.doneText}</div>
            </div>
          )}
        </div>
      ) : (
        <form
          ref={form}
          noValidate
          aria-busy={!ready || busy}
          onSubmit={(event) => {
            event.preventDefault()
            wizard.next()
          }}
        >
          <nav aria-label={t.steps}>
            <ol className="m-0 flex list-none gap-2 p-0">
              {steps.map((item, i) => {
                const current = i === index
                const reached = i <= wizard.furthest
                return (
                  <li key={item.id} className="m-0 min-w-0 flex-1">
                    <button
                      type="button"
                      disabled={!reached || !ready || busy}
                      aria-current={current ? "step" : undefined}
                      onClick={() => wizard.goTo(i)}
                      className="group flex w-full flex-col gap-2 rounded-md py-2 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <span
                        className={cn(
                          "h-1 w-full rounded-full transition-colors",
                          reached ? "bg-primary" : "bg-muted",
                          reached && !current && "bg-primary/40 group-hover:bg-primary/60"
                        )}
                      />
                      <span
                        className={cn(
                          "truncate text-xs max-sm:sr-only",
                          current ? "font-medium text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {item.title}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>

          <div
            ref={heading}
            tabIndex={-1}
            role="group"
            aria-labelledby={`${id}-title`}
            aria-describedby={`${id}-position`}
            className="mt-6 outline-none"
          >
            <div id={`${id}-position`} className="text-sm text-muted-foreground">
              {position}
              {step.optional && ` · ${t.optional}`}
            </div>
            <h2 id={`${id}-title`} className="mt-1 text-xl font-semibold tracking-tight">
              {step.title}
            </h2>
            {step.description && (
              <div className="mt-1 text-sm text-muted-foreground">{step.description}</div>
            )}
          </div>

          {failure && (
            <div
              role="alert"
              className="mt-4 flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {failure.message ?? (failure.kind === "save" ? t.saveFailed : t.submitFailed)}
            </div>
          )}

          <fieldset key={step.id} disabled={!ready || busy} className="mt-6 min-w-0">
            {step.render({ values: wizard.values, errors: wizard.errors, set: wizard.set })}
          </fieldset>

          <div className="mt-8 flex flex-wrap items-center gap-2 border-t pt-4">
            {index > 0 && (
              <Button type="button" variant="outline" disabled={busy} onClick={wizard.back}>
                {t.back}
              </Button>
            )}
            <span
              role="status"
              className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-muted-foreground"
            >
              {wizard.isSaving ? (
                <>
                  <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />
                  {t.saving}
                </>
              ) : (
                wizard.isSaved && (
                  <>
                    <Check className="size-3.5" aria-hidden />
                    {t.saved}
                  </>
                )
              )}
            </span>
            {step.optional && (
              <Button type="button" variant="ghost" disabled={!ready || busy} onClick={wizard.skip}>
                {t.skip}
              </Button>
            )}
            <Button type="submit" disabled={!ready || busy}>
              {busy ? t.finishing : wizard.isLast ? t.finish : t.next}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
