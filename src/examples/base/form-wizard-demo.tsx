"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { z } from "zod"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import {
  FormWizard,
  type WizardFields,
  type WizardResult,
  type WizardStep,
} from "@/registry/bases/base/blocks/form-wizard/components/form-wizard"

type Workshop = {
  title: string
  topic: string
  date: string
  seats: string
  notes: string
}

const EMPTY: Workshop = { title: "", topic: "", date: "", seats: "12", notes: "" }

const TEXT = {
  en: {
    about: ["About the workshop", "What will people learn?"],
    when: ["Date and seats", "You can change both later."],
    extra: ["Anything else?", "Shown to people after they book."],
    title: "Title",
    topic: "Topic",
    pick: "Choose a topic",
    topics: { pottery: "Pottery", baking: "Baking", sewing: "Sewing" },
    date: "Date",
    seats: "Seats",
    seatsHint: "Between 1 and 40.",
    notes: "Notes",
    needTitle: "Enter at least 3 letters.",
    needTopic: "Choose a topic.",
    needDate: "Choose a date.",
    needSeats: "Enter a number from 1 to 40.",
  },
  ar: {
    about: ["عن الورشة", "ماذا سيتعلم المشاركون؟"],
    when: ["الموعد والمقاعد", "يمكنك تغييرهما لاحقًا."],
    extra: ["هل من إضافة؟", "تظهر للمشاركين بعد الحجز."],
    title: "العنوان",
    topic: "المجال",
    pick: "اختر المجال",
    topics: { pottery: "الفخار", baking: "الخَبز", sewing: "الخياطة" },
    date: "التاريخ",
    seats: "المقاعد",
    seatsHint: "من 1 إلى 40.",
    notes: "ملاحظات",
    needTitle: "اكتب ثلاثة أحرف على الأقل.",
    needTopic: "اختر المجال.",
    needDate: "اختر التاريخ.",
    needSeats: "اكتب رقمًا من 1 إلى 40.",
  },
}

// Stands in for a server action.
const pretend = async (): Promise<WizardResult> => {
  await new Promise((resolve) => setTimeout(resolve, 700))
  return { ok: true }
}

export default function FormWizardDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  const id = React.useId()

  function text(
    key: keyof Workshop,
    label: string,
    { values, errors, set }: WizardFields<Workshop>,
    props: React.ComponentProps<typeof Input> & { hint?: string } = {}
  ) {
    const { hint, ...input } = props
    const describedBy = errors[key] ? `${id}-${key}-error` : hint && `${id}-${key}-hint`
    return (
      <Field data-invalid={Boolean(errors[key])}>
        <FieldLabel htmlFor={`${id}-${key}`}>{label}</FieldLabel>
        <Input
          id={`${id}-${key}`}
          value={values[key]}
          onChange={(event) => set(key, event.target.value)}
          aria-invalid={Boolean(errors[key])}
          aria-describedby={describedBy}
          {...input}
        />
        {errors[key] ? (
          <FieldError id={`${id}-${key}-error`}>{errors[key]}</FieldError>
        ) : (
          hint && <FieldDescription id={`${id}-${key}-hint`}>{hint}</FieldDescription>
        )}
      </Field>
    )
  }

  const steps: WizardStep<Workshop>[] = [
    {
      id: "about",
      title: t.about[0],
      description: t.about[1],
      schema: z.object({
        title: z.string().trim().min(3, t.needTitle),
        topic: z.string().min(1, t.needTopic),
      }),
      render: (fields) => (
        <FieldGroup>
          {text("title", t.title, fields)}
          <Field data-invalid={Boolean(fields.errors.topic)}>
            <FieldLabel htmlFor={`${id}-topic`}>{t.topic}</FieldLabel>
            <NativeSelect
              id={`${id}-topic`}
              value={fields.values.topic}
              onChange={(event) => fields.set("topic", event.target.value)}
              aria-invalid={Boolean(fields.errors.topic)}
              aria-describedby={fields.errors.topic ? `${id}-topic-error` : undefined}
            >
              <NativeSelectOption value="">{t.pick}</NativeSelectOption>
              {Object.entries(t.topics).map(([value, label]) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {fields.errors.topic && (
              <FieldError id={`${id}-topic-error`}>{fields.errors.topic}</FieldError>
            )}
          </Field>
        </FieldGroup>
      ),
    },
    {
      id: "when",
      title: t.when[0],
      description: t.when[1],
      schema: z.object({
        date: z.string().min(1, t.needDate),
        seats: z.coerce.number(t.needSeats).int(t.needSeats).min(1, t.needSeats).max(40, t.needSeats),
      }),
      render: (fields) => (
        <FieldGroup>
          {text("date", t.date, fields, { type: "date" })}
          {text("seats", t.seats, fields, { inputMode: "numeric", hint: t.seatsHint })}
        </FieldGroup>
      ),
    },
    {
      id: "extra",
      title: t.extra[0],
      description: t.extra[1],
      optional: true,
      render: ({ values, set }) => (
        <Field>
          <FieldLabel htmlFor={`${id}-notes`}>{t.notes}</FieldLabel>
          <Textarea
            id={`${id}-notes`}
            rows={4}
            value={values.notes}
            onChange={(event) => set("notes", event.target.value)}
          />
        </Field>
      ),
    },
  ]

  return (
    <div className="mx-auto w-full max-w-xl p-6">
      <FormWizard
        steps={steps}
        initialValues={EMPTY}
        onSaveStep={pretend}
        onComplete={pretend}
      />
    </div>
  )
}
