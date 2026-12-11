import { Testimonials } from "@/registry/bases/base/blocks/testimonials-04/components/testimonials-04"
import { dictionary } from "@/registry/bases/base/blocks/testimonials-04/testimonials-04-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Testimonials dictionary={dictionary[locale]} lang={locale} />
}
