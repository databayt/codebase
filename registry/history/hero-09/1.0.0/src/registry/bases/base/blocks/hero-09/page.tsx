import { Hero } from "@/registry/bases/base/blocks/hero-09/components/hero-09"
import { dictionary } from "@/registry/bases/base/blocks/hero-09/hero-09-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Hero dictionary={dictionary[locale]} lang={locale} />
}
