import { Theme01 } from "@/registry/bases/base/blocks/theme-01/components/theme-01"
import { dictionary } from "@/registry/bases/base/blocks/theme-01/theme-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Theme01 dictionary={dictionary[locale]} lang={locale} />
}
