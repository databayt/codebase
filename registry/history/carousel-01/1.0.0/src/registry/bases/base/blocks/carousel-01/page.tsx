import { Carousel } from "@/registry/bases/base/blocks/carousel-01/components/carousel-01"
import { dictionary } from "@/registry/bases/base/blocks/carousel-01/carousel-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Carousel dictionary={dictionary[locale]} lang={locale} />
}
