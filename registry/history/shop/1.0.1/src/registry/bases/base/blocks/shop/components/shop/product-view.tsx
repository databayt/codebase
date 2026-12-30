"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import {
  choose,
  findVariant,
  fromPrice,
  MAX_QUANTITY,
  valueState,
  type Choice,
  type ShopProduct,
} from "./catalog"
import type { ShopStrings } from "./dictionary"
import { Picture, Stepper } from "./parts"

type Props = {
  product: ShopProduct
  /** How many of each variant the cart already holds. */
  held: (variantId: string) => number
  cartFull: boolean
  ready: boolean
  money: (value: number) => string
  t: ShopStrings
  onAdd: (variantId: string, quantity: number, price: number) => void
}

export function ProductView({ product, held, cartFull, ready, money, t, onAdd }: Props) {
  const [choice, setChoice] = React.useState<Choice>(() =>
    Object.fromEntries(
      (product.axes ?? []).flatMap((axis) =>
        axis.values.length === 1 ? [[axis.id, axis.values[0].id]] : []
      )
    )
  )
  const [picture, setPicture] = React.useState(0)
  const [wanted, setWanted] = React.useState(1)
  const id = React.useId()

  const variant = findVariant(product, choice)
  const missingAxis = (product.axes ?? []).find((axis) => !choice[axis.id])
  const room = variant ? Math.min(variant.stock, MAX_QUANTITY) - held(variant.id) : 0
  const quantity = Math.max(1, Math.min(wanted, room))
  const soldOut = variant ? variant.stock < 1 : product.variants.every((v) => v.stock < 1)
  const images = product.images ?? []

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="min-w-0">
        <Picture src={images[picture] ?? images[0]} className="aspect-square w-full" />
        {images.length > 1 && (
          <div className="mt-2 flex gap-2 overflow-x-auto p-1">
            {images.map((src, i) => (
              <button
                key={i}
                type="button"
                aria-label={t.picture.replace("{n}", String(i + 1))}
                aria-pressed={i === picture}
                onClick={() => setPicture(i)}
                className="shrink-0 rounded-lg outline-none ring-offset-2 ring-offset-background focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:ring-2 aria-pressed:ring-primary"
              >
                <Picture src={src} className="size-16" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <div>
          <div className="text-sm text-muted-foreground">{product.category}</div>
          <div data-slot="shop-price" className="mt-1 text-2xl font-semibold">
            {variant ? (
              <bdi>{money(variant.price)}</bdi>
            ) : (
              t.from.replace("{price}", money(fromPrice(product)))
            )}
          </div>
          {product.description && (
            <div className="mt-2 break-words text-muted-foreground">{product.description}</div>
          )}
        </div>

        {(product.axes ?? []).map((axis) => (
          <fieldset key={axis.id} className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-medium">{axis.name}</legend>
            <div className="flex flex-wrap gap-2">
              {axis.values.map((value) => {
                const { disabled, state } = valueState(product, choice, axis.id, value.id)
                const why = state === "missing" ? t.notMade : state === "soldOut" ? t.soldOut : ""
                return (
                  <label key={value.id} className="relative">
                    <input
                      type="radio"
                      name={`${id}-${axis.id}`}
                      value={value.id}
                      checked={choice[axis.id] === value.id}
                      disabled={disabled}
                      aria-label={why ? `${value.name} (${why})` : value.name}
                      onChange={() => {
                        setChoice(choose(product, choice, axis.id, value.id))
                        setWanted(1)
                      }}
                      className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none disabled:cursor-default"
                    />
                    <span
                      title={why || undefined}
                      data-state={state}
                      className={cn(
                        "pointer-events-none flex h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:opacity-40",
                        state === "missing" && "border-dashed text-muted-foreground",
                        state === "soldOut" && "line-through"
                      )}
                    >
                      {value.name}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}

        <div className="text-sm" role="status">
          {soldOut ? (
            <span className="font-medium text-destructive">{t.soldOut}</span>
          ) : variant ? (
            <span className="text-muted-foreground">
              {room < 1 ? t.inCart : t.left.replace("{n}", String(variant.stock))}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {room > 0 && (
            <Stepper value={quantity} max={room} name={product.name} t={t} onChange={setWanted} />
          )}
          <Button
            type="button"
            data-slot="shop-add"
            className="h-11 flex-1"
            disabled={!ready || !variant || room < 1 || cartFull}
            onClick={() => {
              if (!variant) return
              onAdd(variant.id, quantity, variant.price)
              setWanted(1)
            }}
          >
            {soldOut
              ? t.soldOut
              : missingAxis
                ? t.pick.replace("{axis}", missingAxis.name)
                : cartFull
                  ? t.cartFull
                  : t.add}
          </Button>
        </div>
      </div>
    </div>
  )
}
