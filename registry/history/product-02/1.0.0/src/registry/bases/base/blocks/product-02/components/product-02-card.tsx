import { Badge } from "@/components/ui/badge"
import { MediaFrame } from "@/components/atom/media-frame"
import { Price } from "@/components/atom/price"

export type Product02Item = {
  id: string
  name: string
  subtitle: string
  href: string
  /** Without it a placeholder is drawn. */
  image?: string
  badge?: string
  price: number
  compareAt?: number
  /** Higher is newer. */
  added: number
  /** Filter group id to option ids. */
  tags: Record<string, string[]>
}

export function Product02Card({
  item,
  lang,
  currency,
  compareAtLabel,
}: {
  item: Product02Item
  lang: "en" | "ar"
  currency: string
  compareAtLabel: string
}) {
  return (
    <a
      href={item.href}
      className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <MediaFrame
        ratio="1/1"
        src={item.image}
        sizes="(min-width: 1024px) 25vw, 50vw"
        className="transition-opacity group-hover:opacity-80 motion-reduce:transition-none"
      />
      <div className="space-y-0.5 pt-3 text-sm">
        {item.badge && <Badge variant="secondary">{item.badge}</Badge>}
        <h2 className="text-sm leading-5 font-medium tracking-normal text-balance group-hover:underline">{item.name}</h2>
        <p className="text-muted-foreground">{item.subtitle}</p>
        <p className="pt-1 font-semibold">
          <Price
            amount={item.price}
            compareAt={item.compareAt}
            compareAtLabel={compareAtLabel}
            currency={currency}
            locale={lang}
          />
        </p>
      </div>
    </a>
  )
}
