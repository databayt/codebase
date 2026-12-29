import { Hero10 } from "@/registry/bases/base/blocks/hero-10/components/hero-10"
import { dictionary } from "@/registry/bases/base/blocks/hero-10/hero-10-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Hero10 dictionary={dictionary[locale]} lang={locale} />
}
