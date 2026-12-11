"use client"

import { CardArticle, type CardArticleItem } from "@/components/atom/card-article"

const cover = (hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="hsl(${hue} 55% 60%)"/></svg>`
  )}`

const items: CardArticleItem[] = [
  { id: "1", title: "Designing for RTL", description: "Logical properties make bidirectional layouts simple.", link: "#one", image: cover(200), date: "Dec 1", author: "Sara" },
  { id: "2", title: "Atoms and blocks", description: "How a component hierarchy keeps a registry honest.", link: "#two", image: cover(340), date: "Dec 4", author: "Omar" },
]

export default function CardArticleDemo() {
  return <CardArticle items={items} onEdit={() => {}} onShare={() => {}} onDelete={() => {}} />
}
