import { Brochure01 } from "@/registry/bases/base/blocks/brochure-01/components/brochure-01"
import { dictionary } from "@/registry/bases/base/blocks/brochure-01/brochure-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Brochure01 dictionary={dictionary[locale]} lang={locale} />
}
