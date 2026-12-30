"use client"

import * as React from "react"
import { Minus, Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

import {
  addLine,
  formatMoney,
  MAX_NOTE,
  MAX_QUANTITY,
  type CartLine,
  type MenuGroup,
  type MenuItem,
} from "./cart"
import type { OrderMenuLang, OrderMenuStrings } from "./dictionary"

export function QuantityStepper({
  value,
  min = 1,
  onChange,
  t,
  label,
}: {
  value: number
  min?: number
  onChange: (value: number) => void
  t: OrderMenuStrings
  label?: string
}) {
  return (
    <div
      role="group"
      aria-label={label ? `${t.quantity}: ${label}` : t.quantity}
      className="flex shrink-0 items-center rounded-full border"
    >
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
      <span className="min-w-8 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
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

function hint(group: MenuGroup, t: OrderMenuStrings) {
  const [text, n] =
    group.min === group.max
      ? [t.chooseExactly, group.max]
      : group.min > 0 && group.max >= group.options.length
        ? [t.chooseAtLeast, group.min]
        : [t.chooseUpTo, group.max]
  return text.replace("{n}", String(n))
}

type ItemProps = {
  item: MenuItem
  currency: string
  lang: OrderMenuLang
  t: OrderMenuStrings
  cart: CartLine[]
  onAdd: (line: CartLine) => void
}

function ItemForm({ item, cart, currency, lang, t, onAdd }: ItemProps) {
  const groups = item.groups ?? []
  const [picked, setPicked] = React.useState(() =>
    groups.flatMap((group) =>
      group.min === 1 && group.max === 1
        ? (group.options.find((option) => !option.soldOut)?.id ?? [])
        : []
    )
  )
  const [quantity, setQuantity] = React.useState(1)
  const [note, setNote] = React.useState("")
  const id = React.useId()
  const money = (value: number) => formatMoney(value, currency, lang)

  // The menu may change while the sheet is open, so read the choices against it.
  const options = groups.flatMap((group) => group.options)
  const chosen = options.filter((option) => !option.soldOut && picked.includes(option.id))
  const count = (group: MenuGroup) => group.options.filter((o) => chosen.includes(o)).length
  const valid =
    !item.soldOut &&
    groups.every((group) => count(group) >= group.min && count(group) <= group.max)
  const total = chosen.reduce((sum, option) => sum + option.price, item.price) * quantity

  const line = { itemId: item.id, optionIds: chosen.map((o) => o.id), quantity, note }
  // A full cart refuses a new line, so say so before the customer presses.
  const full = addLine(cart, line) === cart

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
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid && !full) onAdd(line)
      }}
    >
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pb-4">
        {groups.map((group) => {
          const radio = group.min === 1 && group.max === 1
          return (
            <fieldset key={group.id} className="min-w-0">
              <legend className="mb-2 flex w-full items-baseline justify-between gap-2">
                <span className="font-semibold">{group.name}</span>
                <span className="text-xs text-muted-foreground">
                  {group.min > 0 && `${t.required} · `}
                  {hint(group, t)}
                </span>
              </legend>
              {group.options.map((option) => {
                const checked = chosen.includes(option)
                return (
                  <label
                    key={option.id}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center gap-3 border-b py-2 last:border-b-0",
                      option.soldOut && "cursor-default text-muted-foreground"
                    )}
                  >
                    <input
                      type={radio ? "radio" : "checkbox"}
                      name={`${id}-${group.id}`}
                      className="size-5 shrink-0 accent-primary"
                      checked={checked}
                      disabled={
                        option.soldOut ||
                        (!checked && group.max > 1 && count(group) >= group.max)
                      }
                      onChange={() => toggle(group, option.id)}
                    />
                    <span className="min-w-0 flex-1 break-words">{option.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {option.soldOut ? (
                        t.soldOut
                      ) : (
                        option.price !== 0 && <bdi>+{money(option.price)}</bdi>
                      )}
                    </span>
                  </label>
                )
              })}
            </fieldset>
          )
        })}
        <div>
          <label htmlFor={`${id}-note`} className="mb-2 block font-semibold">
            {t.note}
          </label>
          <Input
            id={`${id}-note`}
            value={note}
            maxLength={MAX_NOTE}
            placeholder={t.notePlaceholder}
            className="h-11"
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>
      <div className="flex items-center gap-3 border-t p-4">
        <QuantityStepper value={quantity} onChange={setQuantity} t={t} />
        <Button type="submit" disabled={!valid || full} className="h-12 min-w-0 flex-1 rounded-full">
          <span className="truncate">
            {item.soldOut ? t.soldOut : full ? t.cartFull : t.add.replace("{price}", money(total))}
          </span>
        </Button>
      </div>
    </form>
  )
}

export function ItemSheet({
  item,
  open,
  onClose,
  ...props
}: Omit<ItemProps, "item"> & {
  item?: MenuItem
  open: boolean
  onClose: () => void
}) {
  return (
    <Sheet open={open && !!item} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        dir={props.lang === "ar" ? "rtl" : "ltr"}
        className="mx-auto max-h-[92dvh] w-full max-w-lg gap-0 rounded-t-2xl text-start"
      >
        {item && (
          <>
            <div className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <SheetTitle className="text-lg font-bold break-words">{item.name}</SheetTitle>
                <SheetDescription className={cn(!item.description && "sr-only")}>
                  {item.description ?? item.name}
                </SheetDescription>
                <bdi className="mt-1 block font-semibold">
                  {formatMoney(item.price, props.currency, props.lang)}
                </bdi>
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
            <ItemForm key={item.id} item={item} {...props} />
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
