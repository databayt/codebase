"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"

import type { PipelineBoardStrings } from "./dictionary"

type Props = {
  title: string
  required: boolean
  value: string
  dir: "ltr" | "rtl"
  t: PipelineBoardStrings
  onChange: (value: string) => void
  onCancel: () => void
  onConfirm: (reason: string) => void
}

/** Mounted only while a move waits for its reason. The text lives outside, so closing keeps it. */
export function ReasonDialog({ title, required, value, dir, t, onChange, onCancel, onConfirm }: Props) {
  const id = React.useId()
  const [missing, setMissing] = React.useState(false)
  const field = React.useRef<HTMLTextAreaElement>(null)

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent dir={dir} showCloseButton={false} aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="text-start break-words">{title}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-3 text-start"
          onSubmit={(event) => {
            event.preventDefault()
            const reason = value.trim()
            if (required && !reason) {
              setMissing(true)
              field.current?.focus()
            } else onConfirm(reason)
          }}
        >
          <label htmlFor={id} className="text-sm font-medium">
            {required ? t.reason : `${t.reason} (${t.optional})`}
          </label>
          <Textarea
            ref={field}
            id={id}
            value={value}
            maxLength={500}
            required={required}
            aria-invalid={missing}
            aria-describedby={missing ? `${id}-error` : undefined}
            className="text-base"
            onChange={(event) => {
              setMissing(false)
              onChange(event.target.value)
            }}
          />
          {missing && (
            <div id={`${id}-error`} role="alert" className="text-sm text-destructive">
              {t.needReason}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-11 px-5" onClick={onCancel}>
              {t.cancel}
            </Button>
            <Button type="submit" className="h-11 px-5">
              {t.confirm}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
