"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { BookReader, type Book, type BookBlock } from "@/registry/bases/base/blocks/book-reader/components/book-reader"

const TEXT = {
  en: {
    title: "A Year of Small Walks",
    author: "An invented book",
    chapters: ["Before the first step", "The road by the water", "Coming home"],
    one: [
      "I began walking for no better reason than a free morning and a pair of shoes that needed wearing.",
      "A short walk asks nothing of you. It does not need a map, a plan or good weather.",
      "Go slowly enough to notice what you usually pass.",
      "a bottle of water",
      "a hat for the sun",
      "somewhere to sit",
      "By the second week I knew which doors were painted and which only looked it.",
    ],
    footnote: "Shoes matter less than people say, until the day they matter completely.",
    two: "The path follows the water for an hour. Herons stand in it as if they were waiting for a bus.",
    three: "The way back is never the way out. The light has moved, and so have you.",
    more: "I wrote down the names of the streets, then stopped writing and simply walked them.",
  },
  ar: {
    title: "عامٌ من النُّزهات القصيرة",
    author: "كتاب متخيَّل",
    chapters: ["قبل الخطوة الأولى", "الطريق بجانب الماء", "العودة إلى البيت"],
    one: [
      "بدأتُ المشيَ لسببٍ بسيط: صباحٌ فارغ، وحذاءٌ لم أستعمله بعد.",
      "النزهة القصيرة لا تطلب منك شيئًا. لا خريطةً ولا خطةً ولا طقسًا جميلًا.",
      "امشِ على مَهَلٍ حتى ترى ما تمرّ به كلَّ يوم.",
      "قارورة ماء",
      "قبعة تقي من الشمس",
      "مكان تجلس فيه",
      "في الأسبوع الثاني صرتُ أعرف أيَّ الأبواب مطليٌّ حقًّا وأيّها يبدو كذلك فقط.",
    ],
    footnote: "الحذاء أقلُّ أهميةً مما يقال، إلى أن يأتي يوم يصير فيه كلَّ شيء.",
    two: "يسير الممر بمحاذاة الماء ساعةً كاملة، ويقف فيه مالك الحزين كأنه ينتظر الحافلة.",
    three: "طريق العودة ليس طريق الذهاب. تغيّر الضوء، وتغيّرتَ أنت.",
    more: "كنت أدوّن أسماء الشوارع، ثم تركت التدوين ومشيت فيها فحسب.",
  },
}

/** A drawing made here, so the preview loads nothing. */
const hills = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http" + "://www.w3.org/2000/svg' viewBox='0 0 400 160'><rect width='400' height='160' fill='rgb(214,228,236)'/><circle cx='310' cy='45' r='20' fill='rgb(240,200,110)'/><path d='M0 120Q100 60 210 115T400 100V160H0Z' fill='rgb(120,150,110)'/></svg>"
)}`

const wait = () => new Promise((resolve) => setTimeout(resolve, 500))
const ok = async () => ({ ok: true as const })

export default function BookReaderDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  const count = React.useRef(0)

  const more = (prefix: string): BookBlock[] =>
    Array.from({ length: 6 }, (_, i) => ({ id: `${prefix}${i}`, type: "paragraph", text: `${t.more} ${t.one[i % 3]}` }))

  const book: Book = {
    id: `walks-${lang}`,
    title: t.title,
    author: t.author,
    lang,
    chapters: [
      {
        id: "c1",
        title: t.chapters[0],
        blocks: [
          { id: "a", type: "paragraph", text: t.one[0] },
          { id: "b", type: "paragraph", text: t.one[1] },
          { id: "c", type: "quote", text: t.one[2] },
          { id: "d", type: "list", items: t.one.slice(3, 6) },
          { id: "e", type: "image", src: hills, alt: t.chapters[1] },
          { id: "f", type: "paragraph", text: t.one[6] },
          { id: "g", type: "footnote", marker: "1", text: t.footnote },
          ...more("m"),
        ],
      },
      { id: "c2", title: t.chapters[1] },
      { id: "c3", title: t.chapters[2] },
    ],
  }

  async function create() {
    await wait()
    return { ok: true as const, id: `r${++count.current}` }
  }

  return (
    <BookReader
      book={book}
      storageKey="book-reader-demo"
      loadChapter={async (id) => {
        await wait()
        const text = id === "c2" ? t.two : t.three
        return { ok: true, blocks: [{ id: `${id}-0`, type: "paragraph", text }, ...more(`${id}-`).slice(1)] }
      }}
      onPositionChange={ok}
      onAddBookmark={create}
      onRemoveBookmark={ok}
      onAddHighlight={create}
      onRemoveHighlight={ok}
    />
  )
}
