import { Search02 } from "@/registry/bases/base/blocks/search-02/components/search-02"
import { dictionary } from "@/registry/bases/base/blocks/search-02/search-02-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Search02 dictionary={dictionary[locale]} lang={locale} />
}
