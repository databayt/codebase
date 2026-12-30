"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  ArticleEditor,
  type Article,
  type SaveRequest,
} from "@/registry/bases/base/blocks/article-editor/components/article-editor"

const TEXT = {
  en: {
    title: "Looking after a small balcony garden",
    slug: "looking-after-a-small-balcony-garden",
    summary: "Five habits that keep pots alive through a hot month.",
    head: "Water in the evening",
    body: "Soil keeps the water longer when the sun is down. Touch it first and water only when it feels dry.",
    bold: "Touch it first",
    list: "Empty the saucers\nTurn each pot once a week\nCut dead leaves",
    quote: "A plant tells you what it needs, slowly.",
  },
  ar: {
    title: "العناية بحديقة صغيرة على الشرفة",
    slug: "العناية-بحديقة-صغيرة-على-الشرفة",
    summary: "خمس عادات تبقي نباتات الأصص حية في شهر حار.",
    head: "اسقِ في المساء",
    body: "يحتفظ التراب بالماء مدة أطول بعد غياب الشمس. المسه أولًا ولا تسقِ إلا إذا جف.",
    bold: "المسه أولًا",
    list: "أفرغ الصحون\nأدر كل أصيص مرة في الأسبوع\nقص الأوراق الميتة",
    quote: "النبتة تخبرك بحاجتها على مهل.",
  },
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

export default function ArticleEditorDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  const from = t.body.indexOf(t.bold)

  const article: Article = {
    id: "article-1",
    version: 1,
    status: "draft",
    title: t.title,
    slug: t.slug,
    summary: t.summary,
    cover: null,
    blocks: [
      { id: "b1", type: "heading", text: t.head, marks: [] },
      { id: "b2", type: "paragraph", text: t.body, marks: [{ type: "bold", from, to: from + t.bold.length }] },
      { id: "b3", type: "list", text: t.list, marks: [] },
      { id: "b4", type: "quote", text: t.quote, marks: [] },
    ],
  }

  // These stand in for server actions.
  async function save({ id, version, action, publishAt }: SaveRequest) {
    await wait()
    const status = action === "publish" ? "published" : action === "schedule" ? "scheduled" : "draft"
    return { ok: true as const, id: id ?? "article-1", version: version + 1, status: status as Article["status"], publishAt }
  }
  async function upload(file: File) {
    await wait()
    return { ok: true as const, url: URL.createObjectURL(file) }
  }

  return <ArticleEditor article={article} onSave={save} onUpload={upload} timeZone="Africa/Cairo" storageKey="article-editor-demo" />
}
