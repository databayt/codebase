"use client"

import * as React from "react"
import { Building2, DoorOpen, Home, Tent } from "lucide-react"

import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { NumberStepper } from "@/components/atom/number-stepper"
import type {
  CountKey,
  OnboardingData,
  OnboardingDictionary,
} from "@/registry/bases/base/blocks/onboarding-01/components/onboarding-01"

const icons = { house: Home, apartment: Building2, room: DoorOpen, camp: Tent }
export type PlaceType = keyof typeof icons

export const limits = { title: { min: 5, max: 60 }, description: { min: 20, max: 500 } }

type StepProps = {
  dictionary: OnboardingDictionary
  data: OnboardingData
  onChange: (patch: Partial<OnboardingData>) => void
}

export function TypeStep({ dictionary, data, onChange }: StepProps) {
  const uid = React.useId()

  return (
    <RadioGroup
      aria-label={dictionary.steps.type.title}
      value={data.type}
      onValueChange={(type) => onChange({ type: type as PlaceType })}
      className="sm:grid-cols-2"
    >
      {dictionary.types.map((option) => {
        const Icon = icons[option.id]
        const id = `${uid}-${option.id}`
        return (
          <label
            key={option.id}
            className="flex cursor-pointer flex-col gap-3 rounded-2xl border-2 bg-card p-4 transition-colors hover:border-foreground/40 has-data-checked:border-foreground has-data-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50 motion-reduce:transition-none"
          >
            <span className="flex items-center justify-between">
              <Icon className="size-7" aria-hidden="true" />
              <RadioGroupItem value={option.id} aria-labelledby={`${id}-title`} aria-describedby={`${id}-hint`} />
            </span>
            <span>
              <span id={`${id}-title`} className="block font-medium">
                {option.title}
              </span>
              <span id={`${id}-hint`} className="block text-sm text-muted-foreground">
                {option.description}
              </span>
            </span>
          </label>
        )
      })}
    </RadioGroup>
  )
}

const countRanges: Record<CountKey, { min: number; max: number }> = {
  guests: { min: 1, max: 16 },
  bedrooms: { min: 0, max: 10 },
  beds: { min: 1, max: 20 },
  bathrooms: { min: 1, max: 10 },
}
const countKeys = Object.keys(countRanges) as CountKey[]

export function CountsStep({ dictionary, data, onChange }: StepProps) {
  return (
    <ul className="divide-y">
      {countKeys.map((key) => {
        const label = dictionary.counts[key]
        return (
          <li key={key} className="flex items-center justify-between gap-4 py-5 first:pt-0">
            <span className="text-lg">{label}</span>
            <NumberStepper
              value={data.counts[key]}
              onValueChange={(value) => onChange({ counts: { ...data.counts, [key]: value } })}
              {...countRanges[key]}
              label={label}
              decrementLabel={`${dictionary.decrease} ${label}`}
              incrementLabel={`${dictionary.increase} ${label}`}
            />
          </li>
        )
      })}
    </ul>
  )
}

export function DetailsStep({ dictionary, data, onChange }: StepProps) {
  const uid = React.useId()

  return (
    <div className="flex flex-col gap-6">
      {(["title", "description"] as const).map((key) => {
        const field = dictionary.fields[key]
        const { min, max } = limits[key]
        const id = `${uid}-${key}`
        const shared = {
          id,
          value: data[key],
          maxLength: max,
          placeholder: field.placeholder,
          "aria-describedby": `${id}-hint`,
        }
        return (
          <div key={key} className="flex flex-col gap-2">
            <label htmlFor={id} className="font-medium">
              {field.label}
            </label>
            {key === "title" ? (
              <Input {...shared} onChange={(event) => onChange({ title: event.target.value })} className="h-11" />
            ) : (
              <Textarea {...shared} onChange={(event) => onChange({ description: event.target.value })} className="min-h-32" />
            )}
            <p id={`${id}-hint`} className="flex justify-between gap-4 text-sm text-muted-foreground">
              <span>{dictionary.minimum.replace("{count}", String(min))}</span>
              <span dir="ltr" className="tabular-nums">
                {data[key].length}/{max}
              </span>
            </p>
          </div>
        )
      })}
    </div>
  )
}

export function ReviewStep({
  dictionary,
  data,
  onEdit,
}: Pick<StepProps, "dictionary" | "data"> & { onEdit: (step: number) => void }) {
  const sections = [
    { step: 0, rows: [[dictionary.typeLabel, dictionary.types.find((t) => t.id === data.type)?.title]] },
    { step: 1, rows: countKeys.map((key) => [dictionary.counts[key], data.counts[key]] as const) },
    {
      step: 2,
      rows: [
        [dictionary.fields.title.label, data.title.trim()],
        [dictionary.fields.description.label, data.description.trim()],
      ],
    },
  ]

  return (
    <div className="divide-y rounded-2xl border bg-card px-5">
      {sections.map(({ step, rows }) => (
        <div key={step} className="flex items-start justify-between gap-4 py-4">
          <dl className="flex min-w-0 flex-col gap-3">
            {rows.map(([label, value]) => (
              <div key={String(label)}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words whitespace-pre-line">{value}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={() => onEdit(step)}
            aria-label={`${dictionary.edit}: ${rows[0]?.[0]}`}
            className="shrink-0 rounded-sm px-2 py-3 text-sm font-medium underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {dictionary.edit}
          </button>
        </div>
      ))}
    </div>
  )
}
