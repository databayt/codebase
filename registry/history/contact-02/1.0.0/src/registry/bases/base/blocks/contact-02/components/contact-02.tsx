"use client"

import * as React from "react"
import { ArrowUpRight, CheckCircle2, Mail, MapPin, Navigation, Phone } from "lucide-react"

import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export type Office = {
  id: string
  city: string
  address: string[]
  phone: string
  hours?: string
  mapImage: string
  directionsHref: string
}

export type Person = {
  name: string
  role: string
  email: string
  phone: string
  image?: string
}

export type ContactDictionary = {
  eyebrow?: string
  title: string
  lead: string
  offices: {
    title: string
    mapAlt: string
    directions: string
    items: Office[]
  }
  team: { title: string; emailLabel: string; callLabel: string; items: Person[] }
  newsletter: {
    title: string
    emailLabel: string
    placeholder: string
    submit: string
    success: string
  }
  social: {
    title: string
    items: { label: string; href: string }[]
  }
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
}

function SectionTitle({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon aria-hidden className="size-5" />
      <h3 className="text-xl font-semibold">{children}</h3>
    </div>
  )
}

/**
 * Contact page: a selectable office map, the people to reach, a newsletter
 * sign-up and social links. The map image swaps with the selected office.
 */
export function Contact({
  dictionary,
  lang,
  className,
}: {
  dictionary: ContactDictionary
  lang: "en" | "ar"
  className?: string
}) {
  const dir = lang === "ar" ? "rtl" : "ltr"
  const { offices, team, newsletter, social } = dictionary
  const [selectedId, setSelectedId] = React.useState(offices.items[0]?.id)
  const selected =
    offices.items.find((o) => o.id === selectedId) ?? offices.items[0]
  const [subscribed, setSubscribed] = React.useState(false)
  const emailId = React.useId()

  return (
    <section
      dir={dir}
      className={cn(
        "mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-12 md:py-20",
        className
      )}
    >
      <header className="flex flex-col items-center gap-2 text-center">
        {dictionary.eyebrow && (
          <p className="text-sm font-medium text-muted-foreground">
            {dictionary.eyebrow}
          </p>
        )}
        <h2 className="font-heading text-3xl font-bold text-balance md:text-5xl">
          {dictionary.title}
        </h2>
        <p className="max-w-prose text-base text-muted-foreground md:text-lg">
          {dictionary.lead}
        </p>
      </header>

      {/* Offices + map */}
      {selected && (
        <div className="flex flex-col gap-6">
          <SectionTitle icon={MapPin}>{offices.title}</SectionTitle>
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col overflow-hidden rounded-xl border">
              <div className="relative h-64 w-full bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selected.mapImage}
                  alt={`${offices.mapAlt} ${selected.city}`}
                  className="absolute inset-0 size-full object-cover"
                />
              </div>
              <Button
                size="lg"
                className="h-14 rounded-none text-base"
                nativeButton={false}
                render={
                  <a
                    href={selected.directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <Navigation aria-hidden="true" />
                {offices.directions}
              </Button>
            </div>
            <ul className="flex flex-col gap-3">
              {offices.items.map((office) => {
                const isSelected = office.id === selected.id
                return (
                  <li key={office.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedId(office.id)}
                      className={cn(
                        "w-full rounded-xl p-4 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        isSelected ? "bg-muted" : "hover:bg-muted/50"
                      )}
                    >
                      <span className="block font-bold">{office.city}</span>
                      <span className="mt-1 block text-muted-foreground">
                        {office.address.map((line) => (
                          <span key={line} className="block">
                            {line}
                          </span>
                        ))}
                        <span dir="ltr" className="block text-start">
                          {office.phone}
                        </span>
                        {office.hours && (
                          <span className="block text-sm">{office.hours}</span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}

      {/* People */}
      <div className="flex flex-col gap-6">
        <SectionTitle icon={Mail}>{team.title}</SectionTitle>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {team.items.map((person) => (
            <li key={person.email}>
              <Card className="h-full items-center gap-3 p-5 text-center">
                <Avatar className="size-20">
                  {person.image && <AvatarImage src={person.image} alt="" />}
                  <AvatarFallback>{initials(person.name)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{person.name}</p>
                  <p className="text-sm text-muted-foreground">{person.role}</p>
                </div>
                <div className="mt-auto flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    nativeButton={false}
                    render={<a href={`mailto:${person.email}`} />}
                  >
                    <Mail aria-hidden="true" />
                    <span className="sr-only">
                      {team.emailLabel} {person.name}
                    </span>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    nativeButton={false}
                    render={<a href={`tel:${person.phone.replace(/\s/g, "")}`} />}
                  >
                    <Phone aria-hidden="true" />
                    <span className="sr-only">
                      {team.callLabel} {person.name}
                    </span>
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </div>

      {/* Newsletter */}
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 text-center">
        <h3 className="text-lg font-semibold md:text-xl">{newsletter.title}</h3>
        {subscribed ? (
          <p
            role="status"
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <CheckCircle2 aria-hidden="true" className="size-4 text-primary" />
            {newsletter.success}
          </p>
        ) : (
          <form
            className="flex w-full items-center gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              setSubscribed(true)
            }}
          >
            <label htmlFor={emailId} className="sr-only">
              {newsletter.emailLabel}
            </label>
            <Input
              id={emailId}
              type="email"
              required
              placeholder={newsletter.placeholder}
            />
            <Button type="submit">{newsletter.submit}</Button>
          </form>
        )}
      </div>

      {/* Social */}
      <div className="flex flex-col items-center gap-4">
        <h3 className="text-lg font-semibold md:text-xl">{social.title}</h3>
        <ul className="flex flex-wrap items-center justify-center gap-2">
          {social.items.map((item) => (
            <li key={item.label}>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                {item.label}
                <ArrowUpRight aria-hidden="true" className="rtl:-scale-x-100" />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
