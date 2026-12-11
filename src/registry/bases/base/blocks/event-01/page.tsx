import { Event } from "@/registry/bases/base/blocks/event-01/components/event-01"
import { dictionary } from "@/registry/bases/base/blocks/event-01/event-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Event dictionary={dictionary[locale]} lang={locale} />
}
