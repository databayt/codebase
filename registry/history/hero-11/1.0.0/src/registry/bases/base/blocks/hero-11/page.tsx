import { Hero11 } from "@/registry/bases/base/blocks/hero-11/components/hero-11"
import { dictionary } from "@/registry/bases/base/blocks/hero-11/hero-11-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Hero11 dictionary={dictionary[locale]} lang={locale} />
}
