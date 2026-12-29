import { Listing } from "@/registry/bases/base/blocks/listing-01/components/listing-01"
import { dictionary } from "@/registry/bases/base/blocks/listing-01/listing-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Listing dictionary={dictionary[locale]} lang={locale} />
}
