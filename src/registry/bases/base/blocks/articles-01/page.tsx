import { Articles } from "@/registry/bases/base/blocks/articles-01/components/articles-01"
import { dictionary } from "@/registry/bases/base/blocks/articles-01/articles-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Articles dictionary={dictionary[locale]} lang={locale} />
}
