"use client"

import * as React from "react"
import { HeartIcon, ShareIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { ar } from "react-day-picker/locale"

import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { AvailabilityCalendar } from "@/components/atom/availability-calendar"
import {
  ListingHeader,
  scrollToSection,
} from "@/registry/bases/base/blocks/listing-01/components/listing-01-header"
import { ListingPhotos } from "@/registry/bases/base/blocks/listing-01/components/listing-01-photos"
import {
  GuestsField,
  nightsLabel,
  quote,
  ReserveBar,
  ReserveCard,
} from "@/registry/bases/base/blocks/listing-01/components/listing-01-reserve"
import {
  Amenities,
  Highlights,
  MeetHost,
  Reviews,
  SleepingPlaces,
  ThingsToKnow,
  type ListingIcon,
} from "@/registry/bases/base/blocks/listing-01/components/listing-01-sections"

export type ListingDictionary = {
  title: string
  summary: string
  share: string
  save: string
  saved: string
  close: string
  sectionsLabel: string
  tabs: { photos: string; amenities: string; reviews: string; host: string }
  photos: { showAll: string; all: string; items: { src?: string; alt: string }[] }
  hostLine: { title: string; detail: string }
  highlights: { icon: ListingIcon; title: string; description: string }[]
  description: string
  sleeping: { title: string; rooms: { name: string; beds: string }[] }
  amenities: { title: string; showAll: string; items: { icon: ListingIcon; label: string }[] }
  calendar: {
    empty: string
    hint: string
    clear: string
    /** `{count}` is replaced; the key is picked by the locale's plural rules. */
    nights: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }
  }
  price: { currency: string; nightly: number; cleaning: number; serviceRate: number }
  reserve: {
    perNight: string
    from: string
    to: string
    addDate: string
    guests: string
    fewer: string
    more: string
    maxGuests: number
    action: string
    check: string
    cleaning: string
    service: string
    total: string
  }
  reviews: {
    title: string
    score: string
    badge: string
    summary: string
    items: { name: string; date: string; text: string }[]
  }
  host: { title: string; name: string; about: string; contact: string; stats: { value: string; label: string }[] }
  things: { title: string; columns: { title: string; rows: string[] }[] }
}

export type Reservation = { from: Date; to: Date; guests: number }

const noSubscribe = () => () => {}
const startOfToday = () => new Date().setHours(0, 0, 0, 0)
/** Days from today that are already booked, as sample data. */
const taken = [6, 7, 15, 16, 17]

/** Rental detail page: photos, details and a reservation that follows the calendar. */
export function Listing({
  dictionary,
  lang,
  className,
  onReserve,
  onShare,
  onSaveChange,
  onContact,
}: {
  dictionary: ListingDictionary
  lang: "en" | "ar"
  className?: string
  onReserve?: (reservation: Reservation) => void
  onShare?: () => void
  onSaveChange?: (saved: boolean) => void
  onContact?: () => void
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const uid = React.useId()
  const [range, setRange] = React.useState<DateRange>()
  const [guests, setGuests] = React.useState(1)
  const [saved, setSaved] = React.useState(false)
  const card = React.useRef<HTMLDivElement>(null)
  // Null on the server: booked days are counted from the visitor's today.
  const today = React.useSyncExternalStore(noSubscribe, startOfToday, () => null)
  const blocked =
    today === null
      ? []
      : taken.map((offset) => {
          const date = new Date(today)
          date.setDate(date.getDate() + offset)
          return date
        })

  const stay = quote(range, dictionary.price, lang)
  const id = (name: string) => `${uid}-${name}`
  const pickDates = () => scrollToSection(id("calendar"))
  const act = () => {
    if (range?.from && range.to && stay.nights) onReserve?.({ from: range.from, to: range.to, guests })
    else pickDates()
  }
  const reserveProps = { dictionary, lang, quote: stay, onPickDates: pickDates, onAction: act }
  const block = "scroll-mt-20 border-t py-10"

  return (
    <article dir={dir} className={cn("mx-auto w-full max-w-6xl px-4 pt-6 pb-28 lg:pb-12", className)}>
      <ListingHeader
        label={dictionary.sectionsLabel}
        tabs={(["photos", "amenities", "reviews", "host"] as const).map((key) => ({
          id: id(key),
          label: dictionary.tabs[key],
        }))}
        reserveLabel={stay.nights ? dictionary.reserve.action : dictionary.reserve.check}
        onReserve={act}
        cardRef={card}
      />

      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">{dictionary.title}</h1>
        <div className="-mx-2.5 flex gap-1">
          <Button type="button" variant="ghost" size="lg" onClick={onShare}>
            <ShareIcon />
            {dictionary.share}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            aria-pressed={saved}
            onClick={() => {
              setSaved(!saved)
              onSaveChange?.(!saved)
            }}
          >
            <HeartIcon className={cn(saved && "fill-destructive text-destructive")} />
            {saved ? dictionary.saved : dictionary.save}
          </Button>
        </div>
      </header>

      <div id={id("photos")} className="mt-4 scroll-mt-20">
        <ListingPhotos
          photos={dictionary.photos.items}
          dir={dir}
          labels={{ showAll: dictionary.photos.showAll, all: dictionary.photos.all, close: dictionary.close }}
        />
      </div>

      <div className="mt-8 grid gap-x-16 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0">
          <div className="pb-8">
            <h2 className="text-xl font-semibold">{dictionary.summary}</h2>
          </div>
          <div className="flex items-center gap-4 border-t py-6">
            <Avatar size="lg">
              <AvatarFallback>{dictionary.host.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{dictionary.hostLine.title}</p>
              <p className="text-sm text-muted-foreground">{dictionary.hostLine.detail}</p>
            </div>
          </div>
          <div className={block}>
            <Highlights items={dictionary.highlights} />
          </div>
          <p className={cn(block, "leading-relaxed")}>{dictionary.description}</p>
          <section className={block}>
            <SleepingPlaces dictionary={dictionary.sleeping} />
          </section>
          <section id={id("amenities")} className={block}>
            <Amenities dictionary={dictionary.amenities} dir={dir} close={dictionary.close} />
          </section>
          <div id={id("calendar")} className={block}>
            <AvailabilityCalendar
              value={range}
              onValueChange={setRange}
              blockedDates={blocked}
              locale={lang === "ar" ? ar : undefined}
              dir={dir}
              labels={{
                empty: dictionary.calendar.empty,
                hint: dictionary.calendar.hint,
                clear: dictionary.calendar.clear,
                nights: (nights) => nightsLabel(nights, dictionary.calendar.nights, lang),
              }}
            />
            <div className="mt-4 max-w-sm lg:hidden">
              <GuestsField dictionary={dictionary.reserve} value={guests} onValueChange={setGuests} />
            </div>
          </div>
        </div>

        <aside className="hidden lg:block">
          <div ref={card} className="sticky top-20">
            <ReserveCard {...reserveProps} guests={guests} onGuestsChange={setGuests} />
          </div>
        </aside>
      </div>

      <section id={id("reviews")} className={block}>
        <Reviews dictionary={dictionary.reviews} />
      </section>
      <section id={id("host")} className={block}>
        <MeetHost dictionary={dictionary.host} onContact={onContact} />
      </section>
      <section className={block}>
        <ThingsToKnow dictionary={dictionary.things} />
      </section>

      <ReserveBar {...reserveProps} />
    </article>
  )
}
