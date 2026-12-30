"use client"

import * as React from "react"
import { Minus, Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import type { CashierLang, CashierStrings } from "./dictionary"
import {
  formatMoney,
  MAX_NOTE,
  MAX_QUANTITY,
  type MenuGroup,
  type MenuItem,
  type TicketLine,
} from "./ticket"

export function Stepper({
  value,
  min = 1,
  label,
  onChange,
  t,
}: {
  value: number
  min?: number
  label: string
  onChange: (value: number) => void
  t: CashierStrings
}) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center rounded-full border">
      <Button
        type="button"
        variant="ghost"
        className="size-11 rounded-full p-0"
        aria-label={t.decrease}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus aria-hidden />
      </Button>
      <span className="min-w-7 text-center font-semibold tabular-nums">{value}</span>
      <Button
        type="button"
        variant="ghost"
        className="size-11 rounded-full p-0"
        aria-label={t.increase}
        disabled={value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  )
}

type Props = {
  item: MenuItem
  /** The line being edited; absent when adding. */
  line?: TicketLine
  currency: string
  lang: CashierLang
  t: CashierStrings
  onSave: (line: TicketLine) => void
}

function hint(group: MenuGroup, t: CashierStrings) {
  const [text, n] =
    group.min === group.max
      ? [t.chooseExactly, group.max]
      : group.min > 0 && group.max >= group.options.length
        ? [t.chooseAtLeast, group.min]
        : [t.chooseUpTo, group.max]
  return text.replace("{n}", String(n))
}

function OptionsForm({ item, line, currency, lang, t, onSave }: Props) {
  const groups = item.groups ?? []
  const [picked, setPicked] = React.useState(
    () =>
      line?.optionIds ??
      groups.flatMap((group) =>
        group.min === 1 && group.max === 1
          ? (group.options.find((option) => !option.soldOut)?.id ?? [])
          : []
      )
  )
  const [quantity, setQuantity] = React.useState(line?.quantity ?? 1)
  const [note, setNote] = React.useState(line?.note ?? "")
  const id = React.useId()
  const money = (value: number) => formatMoney(value, currency, lang)

  const options = groups.flatMap((group) => group.options)
  const chosen = options.filter((option) => !option.soldOut && picked.includes(option.id))
  const count = (group: MenuGroup) => group.options.filter((o) => chosen.includes(o)).length
  const valid =
    !item.soldOut &&
    groups.every((group) => count(group) >= group.min && count(group) <= group.max)
  const total = chosen.reduce((sum, option) => sum + option.price, item.price) * quantity

  function toggle(group: MenuGroup, optionId: string) {
    setPicked((current) => {
      const others = group.max === 1
        ? current.filter((other) => !group.options.some((o) => o.id === other))
        : current
      return current.includes(optionId)
        ? current.filter((other) => other !== optionId)
        : [...others, optionId]
    })
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid) onSave({ itemId: item.id, optionIds: chosen.map((o) => o.id), quantity, note })
      }}
    >
      {groups.map((group) => (
        <fieldset key={group.id} className="min-w-0">
          <legend className="mb-2 flex w-full items-baseline justify-between gap-2">
            <span className="font-semibold">{group.name}</span>
            <span className="text-xs text-muted-foreground">
              {group.min > 0 && `${t.required} · `}
              {hint(group, t)}
            </span>
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {group.options.map((option) => {
              const checked = chosen.includes(option)
              return (
                <label
                  key={option.id}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 has-checked:border-primary has-checked:bg-muted",
                    option.soldOut && "cursor-default text-muted-foreground"
                  )}
                >
                  <input
                    type={group.min === 1 && group.max === 1 ? "radio" : "checkbox"}
                    name={`${id}-${group.id}`}
                    className="size-5 shrink-0 accent-primary"
                    checked={checked}
                    disabled={
                      option.soldOut || (!checked && group.max > 1 && count(group) >= group.max)
                    }
                    onChange={() => toggle(group, option.id)}
                  />
                  <span className="min-w-0 flex-1 break-words">{option.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {option.soldOut ? t.soldOut : option.price !== 0 && <bdi>+{money(option.price)}</bdi>}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
      <div>
        <label htmlFor={`${id}-note`} className="mb-2 block font-semibold">
          {t.note}
        </label>
        <Input
          id={`${id}-note`}
          value={note}
          maxLength={MAX_NOTE}
          className="h-11"
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      <div className="flex items-center gap-3">
        <Stepper value={quantity} label={t.quantity} onChange={setQuantity} t={t} />
        <Button type="submit" disabled={!valid} className="h-12 min-w-0 flex-1">
          <span className="truncate">
            {item.soldOut ? t.soldOut : (line ? t.save : t.add).replace("{price}", money(total))}
          </span>
        </Button>
      </div>
    </form>
  )
}

export function OptionsDialog({
  item,
  onClose,
  ...props
}: Omit<Props, "item"> & { item?: MenuItem; onClose: () => void }) {
  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      {item && (
        <DialogContent
          showCloseButton={false}
          dir={props.lang === "ar" ? "rtl" : "ltr"}
          className="max-h-[90dvh] overflow-y-auto text-start"
        >
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg leading-snug font-bold break-words">{item.name}</DialogTitle>
              <DialogDescription>
                <bdi>{formatMoney(item.price, props.currency, props.lang)}</bdi>
              </DialogDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="size-11 rounded-full p-0"
              aria-label={props.t.close}
              onClick={onClose}
            >
              <X aria-hidden />
            </Button>
          </div>
          <OptionsForm key={item.id} item={item} {...props} />
        </DialogContent>
      )}
    </Dialog>
  )
}
