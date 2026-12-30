"use client"

import * as React from "react"
import { Eye, EyeOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { AuthFlowStrings } from "./dictionary"

type FieldProps = React.ComponentProps<typeof Input> & {
  label: string
  error?: string
  hint?: string
  /** Sits inside the box, at its inline end. */
  end?: React.ReactNode
}

export function Field({ label, error, hint, end, className, children, ...input }: FieldProps) {
  const id = React.useId()
  const note = error ?? hint
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative" dir={input.dir}>
        <Input
          {...input}
          id={id}
          aria-invalid={!!error}
          aria-describedby={note ? `${id}-note` : undefined}
          className={cn("h-11 text-base", !!end && "pe-12", className)}
        />
        {end}
      </div>
      {note && (
        <div
          id={`${id}-note`}
          role={error ? "alert" : undefined}
          className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {note}
        </div>
      )}
      {children}
    </div>
  )
}

export function PasswordField({ t, ...field }: FieldProps & { t: AuthFlowStrings }) {
  const [shown, setShown] = React.useState(false)
  const [caps, setCaps] = React.useState(false)
  const look = (event: React.KeyboardEvent) => setCaps(event.getModifierState("CapsLock"))
  const Icon = shown ? EyeOff : Eye
  return (
    <Field
      {...field}
      type={shown ? "text" : "password"}
      dir="ltr"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      onKeyDown={look}
      onKeyUp={look}
      onBlur={() => setCaps(false)}
      end={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={shown ? t.hide : t.show}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
          className="absolute end-1 top-1"
        >
          <Icon aria-hidden />
        </Button>
      }
    >
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {caps ? t.capsLock : ""}
      </div>
    </Field>
  )
}
