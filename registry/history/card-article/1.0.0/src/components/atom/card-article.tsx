"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { EditIcon, ExternalLinkIcon, ShareIcon, TrashIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"

export type CardArticleItem = {
  title: string
  description: string
  link: string
  image: string
  date: string
  author: string
  /** Passed back to the action callbacks. */
  id?: string
}

export type CardArticleLabels = {
  open: string
  edit: string
  share: string
  delete: string
}

export interface CardArticleProps {
  items: CardArticleItem[]
  /** Context-menu actions; an entry only appears when its callback is given. */
  onEdit?: (item: CardArticleItem) => void
  onShare?: (item: CardArticleItem) => void
  onDelete?: (item: CardArticleItem) => void
  labels?: Partial<CardArticleLabels>
  className?: string
}

const defaultLabels: CardArticleLabels = {
  open: "Open",
  edit: "Edit",
  share: "Share",
  delete: "Delete",
}

/** Article list with a shared hover highlight and an optional context menu. */
export function CardArticle({ items, onEdit, onShare, onDelete, labels, className }: CardArticleProps) {
  const [hovered, setHovered] = React.useState<number | null>(null)
  const t = { ...defaultLabels, ...labels }
  const hasMenu = !!(onEdit || onShare || onDelete)

  return (
    <div className={cn("grid grid-cols-1 gap-6 py-10 lg:grid-cols-2", className)}>
      {items.map((item, idx) => {
        const card = (
          <div
            className="group relative block h-full w-full p-2"
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
          >
            <AnimatePresence>
              {hovered === idx && (
                <motion.span
                  className="absolute inset-0 block size-full rounded-lg bg-muted"
                  layoutId="article-hover-bg"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.15 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15, delay: 0.2 } }}
                />
              )}
            </AnimatePresence>
            <Link href={item.link} className="relative z-20 flex gap-6">
              <div className="relative h-20 w-[30%] shrink-0 overflow-hidden rounded-lg md:h-36 md:w-1/3">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 33vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between py-0 md:py-2">
                <div className="space-y-1 md:space-y-3">
                  <h4 className="line-clamp-2 text-lg font-bold tracking-wide md:line-clamp-1">{item.title}</h4>
                  <p className="line-clamp-2 text-sm leading-relaxed tracking-wide text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <p className="flex items-center gap-1 pt-2 text-xs text-muted-foreground md:gap-2 md:pt-0 md:text-sm">
                  <span>{item.author}</span>
                  <span aria-hidden>·</span>
                  <span>{item.date}</span>
                </p>
              </div>
            </Link>
          </div>
        )

        if (!hasMenu) return <React.Fragment key={item.link}>{card}</React.Fragment>

        return (
          <ContextMenu key={item.link}>
            <ContextMenuTrigger>{card}</ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem render={<Link href={item.link} />}>
                <ExternalLinkIcon />
                {t.open}
              </ContextMenuItem>
              {onEdit && (
                <ContextMenuItem onClick={() => onEdit(item)}>
                  <EditIcon />
                  {t.edit}
                </ContextMenuItem>
              )}
              {onShare && (
                <ContextMenuItem onClick={() => onShare(item)}>
                  <ShareIcon />
                  {t.share}
                </ContextMenuItem>
              )}
              {onDelete && (
                <>
                  <ContextMenuSeparator />
                  <ContextMenuItem variant="destructive" onClick={() => onDelete(item)}>
                    <TrashIcon />
                    {t.delete}
                  </ContextMenuItem>
                </>
              )}
            </ContextMenuContent>
          </ContextMenu>
        )
      })}
    </div>
  )
}
