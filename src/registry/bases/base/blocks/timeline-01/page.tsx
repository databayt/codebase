import { Timeline } from "@/registry/bases/base/blocks/timeline-01/components/timeline-01"
import { dictionary } from "@/registry/bases/base/blocks/timeline-01/timeline-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Timeline dictionary={dictionary[locale]} lang={locale} />
}
