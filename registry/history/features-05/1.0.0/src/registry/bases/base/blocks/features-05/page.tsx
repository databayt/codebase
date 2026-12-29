import { Features05 } from "@/registry/bases/base/blocks/features-05/components/features-05"
import { dictionary } from "@/registry/bases/base/blocks/features-05/features-05-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Features05 dictionary={dictionary[locale]} lang={locale} />
}
