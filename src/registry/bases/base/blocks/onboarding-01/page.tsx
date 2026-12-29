import { Onboarding } from "@/registry/bases/base/blocks/onboarding-01/components/onboarding-01"
import { dictionary } from "@/registry/bases/base/blocks/onboarding-01/onboarding-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Onboarding dictionary={dictionary[locale]} lang={locale} />
}
