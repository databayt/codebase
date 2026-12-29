import { Search } from "@/registry/bases/base/blocks/search-01/components/search-01"
import { dictionary } from "@/registry/bases/base/blocks/search-01/search-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Search dictionary={dictionary[locale]} lang={locale} />
}
