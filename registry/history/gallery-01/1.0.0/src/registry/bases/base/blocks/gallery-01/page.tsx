import { Gallery } from "@/registry/bases/base/blocks/gallery-01/components/gallery-01"
import { dictionary } from "@/registry/bases/base/blocks/gallery-01/gallery-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Gallery dictionary={dictionary[locale]} lang={locale} />
}
