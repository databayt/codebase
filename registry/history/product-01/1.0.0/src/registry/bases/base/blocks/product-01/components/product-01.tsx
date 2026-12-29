"use client"

import * as React from "react"
import { HeartIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Price } from "@/components/atom/price"
import { StarRating } from "@/components/atom/star-rating"
import { Product01Gallery } from "@/registry/bases/base/blocks/product-01/components/product-01-gallery"
import { Product01Options } from "@/registry/bases/base/blocks/product-01/components/product-01-options"

/** A fixed set, so the classes are known to Tailwind and the hue holds in dark mode. */
export type Product01Tone = "stone" | "emerald" | "sky" | "amber"

export type Product01Color = {
  id: string
  name: string
  tone: Product01Tone
  /** Without `src` a labelled placeholder is drawn. */
  images: { label: string; src?: string }[]
  soldOut: string[]
}

export type Product01Dictionary = {
  id: string
  name: string
  category: string
  price: number
  compareAt?: number
  currency: string
  compareAtLabel: string
  rating: { value: number; count: number; label: string }
  galleryLabel: string
  colorLabel: string
  colors: Product01Color[]
  sizeLabel: string
  sizes: string[]
  soldOutLabel: string
  sizeGuide: { label: string; href: string }
  sizeRequired: string
  addToBag: string
  added: string
  favorite: string
  details: { title: string; body: string[] }[]
}

export type Product01Selection = {
  productId: string
  colorId: string
  size: string
}

/** Product detail page: gallery beside colour, size, bag and detail controls. */
export function Product01({
  dictionary,
  lang,
  className,
  onAddToBag,
  onFavoriteChange,
}: {
  dictionary: Product01Dictionary
  lang: "en" | "ar"
  className?: string
  onAddToBag?: (selection: Product01Selection) => void
  onFavoriteChange?: (favorite: boolean) => void
}) {
  const [colorId, setColorId] = React.useState(dictionary.colors[0].id)
  const [size, setSize] = React.useState<string | null>(null)
  const [status, setStatus] = React.useState<"idle" | "missing" | "added">("idle")
  const [favorite, setFavorite] = React.useState(false)
  const sizeGroup = React.useRef<HTMLDivElement>(null)

  const color = dictionary.colors.find((c) => c.id === colorId) ?? dictionary.colors[0]

  const pickColor = (id: string) => {
    const next = dictionary.colors.find((c) => c.id === id)
    setColorId(id)
    if (size && next?.soldOut.includes(size)) setSize(null)
    setStatus("idle")
  }

  const addToBag = () => {
    if (!size) {
      setStatus("missing")
      sizeGroup.current
        ?.querySelector<HTMLElement>("[role=radio]:not([data-disabled])")
        ?.focus()
      return
    }
    setStatus("added")
    onAddToBag?.({ productId: dictionary.id, colorId: color.id, size })
  }

  return (
    <article
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn(
        "mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:py-10",
        className
      )}
    >
      <header className="space-y-2 lg:col-start-2">
        <p className="text-sm text-muted-foreground">{dictionary.category}</p>
        <h1 className="text-2xl font-semibold text-balance">{dictionary.name}</h1>
        <StarRating
          value={dictionary.rating.value}
          count={dictionary.rating.count}
          locale={lang}
          getLabel={(value, max) =>
            dictionary.rating.label
              .replace("{value}", new Intl.NumberFormat(lang).format(value))
              .replace("{max}", new Intl.NumberFormat(lang).format(max))
          }
        />
        <p>
          <Price
            amount={dictionary.price}
            compareAt={dictionary.compareAt}
            compareAtLabel={dictionary.compareAtLabel}
            currency={dictionary.currency}
            locale={lang}
            className="text-xl font-semibold"
          />
        </p>
      </header>

      <div className="min-w-0 lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
        <Product01Gallery key={color.id} label={dictionary.galleryLabel} color={color} />
      </div>

      <div className="flex min-w-0 flex-col gap-6 lg:col-start-2">
        <Product01Options
          dictionary={dictionary}
          color={color}
          size={size}
          invalid={status === "missing"}
          sizeGroupRef={sizeGroup}
          onColorChange={pickColor}
          onSizeChange={(next) => {
            setSize(next)
            setStatus("idle")
          }}
        />

        <div className="flex gap-2">
          <Button size="lg" className="h-12 flex-1 rounded-full" onClick={addToBag}>
            {dictionary.addToBag}
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-12 rounded-full"
            aria-label={dictionary.favorite}
            aria-pressed={favorite}
            onClick={() => {
              setFavorite(!favorite)
              onFavoriteChange?.(!favorite)
            }}
          >
            <HeartIcon
              aria-hidden="true"
              className={cn("size-5", favorite && "fill-current")}
            />
          </Button>
        </div>
        <p role="status" className="-mt-3 min-h-5 text-sm text-muted-foreground">
          {status === "added" && dictionary.added}
        </p>

        <Accordion defaultValue={[dictionary.details[0]?.title]} className="border-y">
          {dictionary.details.map((detail) => (
            <AccordionItem key={detail.title} value={detail.title}>
              <AccordionTrigger className="hover:no-underline">
                {detail.title}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {detail.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </article>
  )
}
