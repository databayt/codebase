"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { VideoIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type CardVideoItem = {
  title: string
  description: string
  link: string
  image: string
  date: string
  author: string
}

export interface CardVideoProps {
  /** The first item is featured; the rest render in a grid. */
  items: CardVideoItem[]
  /** Build the href for an item. Defaults to `item.link`. */
  getHref?: (item: CardVideoItem) => string
  className?: string
}

function HoverBackground() {
  return (
    <motion.span
      className="absolute inset-0 block size-full rounded-lg bg-muted"
      layoutId="video-hover-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.15 } }}
      exit={{ opacity: 0, transition: { duration: 0.15, delay: 0.2 } }}
    />
  )
}

function Meta({ item, className }: { item: CardVideoItem; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <span>{item.author}</span>
      <span aria-hidden>·</span>
      <span>{item.date}</span>
    </p>
  )
}

/** Featured video plus a hover-highlight grid of the rest. */
export function CardVideo({ items, getHref = (item) => item.link, className }: CardVideoProps) {
  const [hovered, setHovered] = React.useState<number | null>(null)

  if (!items || items.length === 0) return null

  const [featured, ...rest] = items

  return (
    <div className="space-y-10">
      <Link
        href={getHref(featured)}
        className="group relative block w-full overflow-hidden rounded-lg"
        onMouseEnter={() => setHovered(-1)}
        onMouseLeave={() => setHovered(null)}
      >
        <AnimatePresence>{hovered === -1 && <HoverBackground />}</AnimatePresence>
        <div className="relative z-20 flex flex-col gap-6 p-2 md:flex-row">
          <div className="relative aspect-video overflow-hidden rounded-lg md:w-2/5">
            <span className="absolute end-2 top-2 z-10 rounded-full bg-black/50 p-2.5 text-white">
              <VideoIcon className="size-5" />
            </span>
            <Image
              src={featured.image}
              alt={featured.title}
              fill
              sizes="(max-width: 768px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center space-y-4 md:w-3/5">
            <h2 className="text-2xl font-bold md:text-3xl">{featured.title}</h2>
            <p className="line-clamp-3 text-muted-foreground">{featured.description}</p>
            <Meta item={featured} />
          </div>
        </div>
      </Link>

      <div className={cn("grid grid-cols-1 gap-6 py-10 md:grid-cols-2 lg:grid-cols-3", className)}>
        {rest.map((item, idx) => (
          <Link
            key={item.link}
            href={getHref(item)}
            className="group relative block h-full w-full p-2"
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
          >
            <AnimatePresence>{hovered === idx && <HoverBackground />}</AnimatePresence>
            <div className="relative z-20">
              <div className="relative aspect-video w-full overflow-hidden rounded-lg">
                <span className="absolute end-2 top-2 z-10 rounded-full bg-black/50 p-1.5 text-white">
                  <VideoIcon className="size-4" />
                </span>
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>
              <h4 className="line-clamp-1 pb-1 pt-3 text-xl font-bold tracking-wide md:text-lg">{item.title}</h4>
              <Meta item={item} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
