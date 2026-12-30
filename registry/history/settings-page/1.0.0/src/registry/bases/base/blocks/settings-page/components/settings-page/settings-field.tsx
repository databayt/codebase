"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { SettingsStrings } from "./dictionary"
import type { SettingsField, SettingsValue } from "./types"
import type { Settings } from "./use-settings"

type Props = { t: SettingsStrings; field: SettingsField; settings: Settings; id: string }

function readable(t: SettingsStrings, field: SettingsField, value: SettingsValue) {
  if (value === null || value === "") return t.none
  if (typeof value === "boolean") return value ? t.on : t.off
  if (field.type === "choice" || field.type === "color") {
    return field.options.find((o) => o.value === value)?.label ?? String(value)
  }
  return field.type === "image" ? "" : String(value)
}

export function SettingsFieldRow({ t, field, settings, id }: Props) {
  const value = settings.shown(field.id)
  const locked = !!field.readOnly
  const error = settings.errors[field.id]
  const conflict = settings.conflicts.some((f) => f.id === field.id)
  const notes = [
    field.description && `${id}-about`,
    field.readOnly && `${id}-why`,
    error && `${id}-error`,
  ]
    .filter(Boolean)
    .join(" ")
  const common = {
    id,
    name: field.id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": notes || undefined,
  }

  return (
    <div data-field={field.id} className="flex flex-col gap-1.5">
      {field.type === "color" ? (
        <div id={`${id}-label`} className="text-sm font-medium">
          {field.label}
        </div>
      ) : (
        <label htmlFor={id} className="text-sm font-medium">
          {field.label}
        </label>
      )}
      {field.description && (
        <div id={`${id}-about`} className="text-sm text-muted-foreground">
          {field.description}
        </div>
      )}

      {(field.type === "text" || field.type === "number") && (
        <Input
          {...common}
          dir="auto"
          inputMode={field.type === "number" ? "decimal" : undefined}
          className={cn("h-10", field.type === "number" && "w-40", locked && "bg-muted")}
          maxLength={field.type === "text" ? field.maxLength : 24}
          readOnly={locked}
          value={String(value ?? "")}
          onChange={(e) => settings.set(field.id, e.target.value)}
        />
      )}
      {field.type === "textarea" && (
        <Textarea
          {...common}
          dir="auto"
          className={cn("min-h-24", locked && "bg-muted")}
          maxLength={field.maxLength}
          readOnly={locked}
          value={String(value ?? "")}
          onChange={(e) => settings.set(field.id, e.target.value)}
        />
      )}
      {field.type === "switch" && (
        <Switch
          {...common}
          disabled={locked}
          checked={value === true}
          onCheckedChange={(checked: boolean) => settings.set(field.id, checked)}
        />
      )}
      {field.type === "choice" && (
        <NativeSelect
          {...common}
          className="w-full max-w-xs"
          disabled={locked}
          value={String(value ?? "")}
          onChange={(e) => settings.set(field.id, e.target.value)}
        >
          {!field.options.some((o) => o.value === value) && (
            <NativeSelectOption value={String(value ?? "")}>{String(value ?? t.none)}</NativeSelectOption>
          )}
          {field.options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
      {field.type === "color" && (
        <div role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={notes || undefined} className="flex flex-wrap gap-2">
          {field.options.map((option) => (
            <label key={option.value} className="relative flex size-11 cursor-pointer items-center justify-center rounded-full border has-checked:ring-2 has-checked:ring-ring has-checked:ring-offset-2 has-checked:ring-offset-background has-disabled:cursor-default has-disabled:opacity-60 has-focus-visible:ring-3 has-focus-visible:ring-ring/50" style={{ background: option.value }}>
              <input
                type="radio"
                name={id}
                className="peer absolute inset-0 cursor-[inherit] opacity-0"
                aria-label={option.label}
                disabled={locked}
                checked={value === option.value}
                onChange={() => settings.set(field.id, option.value)}
              />
              <span className="hidden rounded-full bg-background p-0.5 text-foreground peer-checked:block">
                <Check aria-hidden className="size-3.5" />
              </span>
            </label>
          ))}
        </div>
      )}
      {field.type === "image" && (
        <ImageControl t={t} field={field} settings={settings} common={common} value={value} />
      )}

      {field.readOnly && (
        <div id={`${id}-why`} data-why className="text-sm text-muted-foreground">
          {field.readOnly}
        </div>
      )}
      {error && (
        <div id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </div>
      )}
      {conflict && (
        <div role="alert" data-conflict className="flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm">
          <div className="me-auto break-words">
            {t.conflict.replace("{value}", () => readable(t, field, settings.theirs(field.id)))}
          </div>
          {field.type === "image" && settings.theirs(field.id) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={String(settings.theirs(field.id))} alt="" className="size-10 rounded object-cover" />
          )}
          <Button type="button" variant="outline" onClick={() => settings.keepMine(field.id)}>
            {t.keepMine}
          </Button>
          <Button type="button" variant="outline" onClick={() => settings.takeTheirs(field.id)}>
            {t.takeTheirs}
          </Button>
        </div>
      )}
    </div>
  )
}

function ImageControl({
  t,
  field,
  settings,
  common,
  value,
}: {
  t: SettingsStrings
  field: SettingsField & { type: "image" }
  settings: Settings
  common: Record<string, unknown>
  value: SettingsValue
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const busy = settings.uploading.has(field.id)
  return (
    <div className="flex flex-wrap items-center gap-3">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={String(value)} alt={t.currentImage.replace("{name}", () => field.label)} className="size-20 rounded-lg border object-cover" />
      ) : (
        <div className="flex size-20 items-center justify-center rounded-lg border border-dashed p-1 text-center text-xs text-muted-foreground">
          {t.noImage}
        </div>
      )}
      <input
        {...common}
        ref={input}
        type="file"
        accept={field.accept ?? "image/*"}
        className="peer sr-only"
        disabled={!!field.readOnly}
        onChange={(event) => {
          const file = event.target.files?.[0]
          // So that picking the same file again is noticed.
          event.target.value = ""
          if (file) void settings.upload(field, file)
        }}
      />
      {!field.readOnly && (
        <>
          <Button type="button" variant="outline" className="peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50" onClick={() => input.current?.click()}>
            {t.chooseImage}
          </Button>
          {(value || busy) && (
            <Button type="button" variant="ghost" onClick={() => settings.clear(field.id)}>
              {t.removeImage}
            </Button>
          )}
        </>
      )}
      <div role="status" className="text-sm text-muted-foreground empty:hidden">
        {busy ? t.uploading : ""}
      </div>
    </div>
  )
}
