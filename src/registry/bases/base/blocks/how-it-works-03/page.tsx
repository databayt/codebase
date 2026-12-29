import { HowItWorks03 } from "@/registry/bases/base/blocks/how-it-works-03/components/how-it-works-03"
import { dictionary } from "@/registry/bases/base/blocks/how-it-works-03/how-it-works-03-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <HowItWorks03 dictionary={dictionary[locale]} lang={locale} />
}
