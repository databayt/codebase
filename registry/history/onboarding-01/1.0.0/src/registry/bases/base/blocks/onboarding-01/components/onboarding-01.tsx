"use client"

import * as React from "react"
import { CircleCheck } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  CountsStep,
  DetailsStep,
  limits,
  ReviewStep,
  TypeStep,
  type PlaceType,
} from "@/registry/bases/base/blocks/onboarding-01/components/onboarding-01-steps"

export type CountKey = "guests" | "bedrooms" | "beds" | "bathrooms"

export type OnboardingData = {
  type: PlaceType | null
  counts: Record<CountKey, number>
  title: string
  description: string
}

type StepCopy = { title: string; description: string }

export type OnboardingDictionary = {
  heading: string
  exit: string
  back: string
  next: string
  finish: string
  edit: string
  increase: string
  decrease: string
  /** `{step}` and `{total}` are replaced. */
  progress: string
  /** `{count}` is replaced. */
  minimum: string
  typeLabel: string
  steps: { type: StepCopy; counts: StepCopy; details: StepCopy; review: StepCopy }
  types: { id: PlaceType; title: string; description: string }[]
  counts: Record<CountKey, string>
  fields: Record<"title" | "description", { label: string; placeholder: string }>
  done: StepCopy & { restart: string }
}

const stepKeys = ["type", "counts", "details", "review"] as const

const initial: OnboardingData = {
  type: null,
  counts: { guests: 2, bedrooms: 1, beds: 1, bathrooms: 1 },
  title: "",
  description: "",
}

/** Full-height, four-step setup: choose a type, set counts, describe it, review. */
export function Onboarding({
  dictionary,
  lang,
  className,
  onComplete,
  onExit,
}: {
  dictionary: OnboardingDictionary
  lang: "en" | "ar"
  className?: string
  onComplete?: (data: OnboardingData) => void
  onExit?: (data: OnboardingData) => void
}) {
  const [data, setData] = React.useState(initial)
  const [step, setStep] = React.useState(0)
  const [done, setDone] = React.useState(false)
  const heading = React.useRef<HTMLHeadingElement>(null)

  const key = stepKeys[step] ?? "type"
  const copy = done ? dictionary.done : dictionary.steps[key]
  const detailsValid =
    data.title.trim().length >= limits.title.min && data.description.trim().length >= limits.description.min
  const valid = {
    type: data.type !== null,
    counts: true,
    details: detailsValid,
    review: data.type !== null && detailsValid,
  }[key]
  const progress = dictionary.progress
    .replace("{step}", String(step + 1))
    .replace("{total}", String(stepKeys.length))

  // Tell keyboard and screen reader users where they landed.
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus())
  const goTo = (next: number) => {
    setStep(next)
    focusHeading()
  }
  const change = (patch: Partial<OnboardingData>) => setData((prev) => ({ ...prev, ...patch }))
  const stepProps = { dictionary, data, onChange: change }

  return (
    <form
      dir={lang === "ar" ? "rtl" : "ltr"}
      aria-label={dictionary.heading}
      className={cn("flex min-h-dvh flex-col bg-background", className)}
      onSubmit={(event) => {
        event.preventDefault()
        if (!valid) return
        if (step < stepKeys.length - 1) return goTo(step + 1)
        setDone(true)
        focusHeading()
        onComplete?.(data)
      }}
    >
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3 md:px-8">
        <p className="font-semibold">{dictionary.heading}</p>
        <Button type="button" variant="outline" size="lg" onClick={() => onExit?.(data)} className="rounded-full">
          {dictionary.exit}
        </Button>
      </header>

      <main
        className={cn(
          "mx-auto grid w-full max-w-5xl flex-1 content-center gap-8 px-4 py-10 md:px-8",
          done ? "justify-items-center text-center" : "lg:grid-cols-2 lg:gap-16"
        )}
      >
        {done && <CircleCheck className="size-14" aria-hidden="true" />}
        <div>
          {!done && <p className="mb-3 text-sm font-medium text-muted-foreground">{progress}</p>}
          <h1
            ref={heading}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight text-balance outline-none md:text-4xl"
          >
            {copy.title}
          </h1>
          <p className="mt-3 text-muted-foreground md:text-lg">{copy.description}</p>
        </div>
        {done ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              setData(initial)
              setDone(false)
              goTo(0)
            }}
          >
            {dictionary.done.restart}
          </Button>
        ) : (
          <div className="min-w-0">
            {key === "type" && <TypeStep {...stepProps} />}
            {key === "counts" && <CountsStep {...stepProps} />}
            {key === "details" && <DetailsStep {...stepProps} />}
            {key === "review" && <ReviewStep dictionary={dictionary} data={data} onEdit={goTo} />}
          </div>
        )}
      </main>

      {!done && (
        <footer className="sticky bottom-0 bg-background">
          <div
            role="progressbar"
            aria-label={progress}
            aria-valuemin={1}
            aria-valuemax={stepKeys.length}
            aria-valuenow={step + 1}
            className="flex gap-1.5"
          >
            {stepKeys.map((name, i) => (
              <span key={name} className={cn("h-1.5 flex-1", i <= step ? "bg-primary" : "bg-muted")} />
            ))}
          </div>
          <div className="flex items-center justify-between gap-4 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8">
            {step > 0 ? (
              <Button type="button" variant="link" onClick={() => goTo(step - 1)} className="h-11 px-0 text-foreground underline">
                {dictionary.back}
              </Button>
            ) : (
              <span />
            )}
            <Button
              // The second click of a double click would skip the next step.
              onClick={(event: React.MouseEvent) => {
                if (event.detail > 1) event.preventDefault()
              }}
              type="submit"
              disabled={!valid}
              className="h-11 min-w-28 px-6 text-base"
            >
              {step === stepKeys.length - 1 ? dictionary.finish : dictionary.next}
            </Button>
          </div>
        </footer>
      )}
    </form>
  )
}
