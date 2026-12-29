import { Articles02 } from "@/registry/bases/base/blocks/articles-02/components/articles-02"
import { dictionary } from "@/registry/bases/base/blocks/articles-02/articles-02-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Articles02 dictionary={dictionary[locale]} lang={locale} />
}
