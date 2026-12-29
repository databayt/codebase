"use client"

import {
  BedDouble,
  Car,
  CookingPot,
  KeyRound,
  Laptop,
  MapPin,
  Snowflake,
  Sparkles,
  Tv,
  WashingMachine,
  Waves,
  Wifi,
  XIcon,
} from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { LaurelRating } from "@/components/atom/laurel-rating"
import type { ListingDictionary } from "@/registry/bases/base/blocks/listing-01/components/listing-01"

const icons = {
  wifi: Wifi,
  kitchen: CookingPot,
  parking: Car,
  washer: WashingMachine,
  air: Snowflake,
  tv: Tv,
  workspace: Laptop,
  pool: Waves,
  checkin: KeyRound,
  location: MapPin,
  clean: Sparkles,
}
export type ListingIcon = keyof typeof icons

export const heading = "text-xl font-semibold tracking-tight"

export function Highlights({ items }: { items: ListingDictionary["highlights"] }) {
  return (
    <ul className="flex flex-col gap-5">
      {items.map((item) => {
        const Icon = icons[item.icon]
        return (
          <li key={item.title} className="flex gap-4">
            <Icon className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-muted-foreground">{item.description}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function SleepingPlaces({ dictionary }: { dictionary: ListingDictionary["sleeping"] }) {
  return (
    <>
      <h2 className={heading}>{dictionary.title}</h2>
      <ul className="mt-5 flex gap-4 overflow-x-auto pb-1">
        {dictionary.rooms.map((room) => (
          <li key={room.name} className="w-48 shrink-0 rounded-xl border p-5">
            <BedDouble className="size-6" aria-hidden="true" />
            <p className="mt-4 font-medium">{room.name}</p>
            <p className="text-sm text-muted-foreground">{room.beds}</p>
          </li>
        ))}
      </ul>
    </>
  )
}

function AmenityList({ items }: { items: ListingDictionary["amenities"]["items"] }) {
  return (
    <ul className="grid gap-x-12 gap-y-4 sm:grid-cols-2">
      {items.map((item) => {
        const Icon = icons[item.icon]
        return (
          <li key={item.label} className="flex items-center gap-4">
            <Icon className="size-6 shrink-0" aria-hidden="true" />
            {item.label}
          </li>
        )
      })}
    </ul>
  )
}

export function Amenities({
  dictionary,
  dir,
  close,
}: {
  dictionary: ListingDictionary["amenities"]
  dir: "ltr" | "rtl"
  close: string
}) {
  return (
    <>
      <h2 className={`${heading} mb-5`}>{dictionary.title}</h2>
      <AmenityList items={dictionary.items.slice(0, 6)} />
      <Dialog>
        <DialogTrigger render={<Button variant="outline" size="lg" className="mt-6" />}>
          {dictionary.showAll}
        </DialogTrigger>
        <DialogContent dir={dir} showCloseButton={false} className="max-h-[85dvh] overflow-y-auto motion-reduce:animate-none">
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="text-lg font-semibold">{dictionary.title}</DialogTitle>
            <DialogClose render={<Button variant="ghost" size="icon-lg" aria-label={close} />}>
              <XIcon />
            </DialogClose>
          </div>
          <AmenityList items={dictionary.items} />
        </DialogContent>
      </Dialog>
    </>
  )
}

export function Reviews({ dictionary }: { dictionary: ListingDictionary["reviews"] }) {
  return (
    <>
      <h2 className="sr-only">{dictionary.title}</h2>
      <LaurelRating value={dictionary.score} title={dictionary.badge} description={dictionary.summary} />
      <ul className="mt-10 grid gap-8 md:grid-cols-2 md:gap-x-16">
        {dictionary.items.map((review) => (
          <li key={review.name}>
            <div className="flex items-center gap-3">
              <Avatar size="lg">
                <AvatarFallback>{review.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{review.name}</p>
                <p className="text-sm text-muted-foreground">{review.date}</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed">{review.text}</p>
          </li>
        ))}
      </ul>
    </>
  )
}

export function MeetHost({
  dictionary,
  onContact,
}: {
  dictionary: ListingDictionary["host"]
  onContact?: () => void
}) {
  return (
    <>
      <h2 className={`${heading} mb-6`}>{dictionary.title}</h2>
      <div className="grid gap-8 md:grid-cols-[20rem_1fr]">
        <div className="flex items-center justify-between gap-6 rounded-3xl border bg-card p-6 shadow-lg">
          <div className="flex flex-col items-center text-center">
            <Avatar className="size-20">
              <AvatarFallback className="text-2xl">{dictionary.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <p className="mt-3 text-2xl font-semibold">{dictionary.name}</p>
          </div>
          <dl className="min-w-24 divide-y">
            {dictionary.stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse py-2 first:pt-0 last:pb-0">
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="text-xl font-bold">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="leading-relaxed">{dictionary.about}</p>
          <Button type="button" variant="outline" size="lg" onClick={onContact} className="mt-5">
            {dictionary.contact}
          </Button>
        </div>
      </div>
    </>
  )
}

export function ThingsToKnow({ dictionary }: { dictionary: ListingDictionary["things"] }) {
  return (
    <>
      <h2 className={`${heading} mb-6`}>{dictionary.title}</h2>
      <div className="grid gap-8 md:grid-cols-3">
        {dictionary.columns.map((column) => (
          <div key={column.title}>
            <h3 className="mb-3 text-base font-medium">{column.title}</h3>
            <ul className="flex flex-col gap-3 text-sm text-muted-foreground">
              {column.rows.map((row) => (
                <li key={row}>{row}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  )
}
