import { Videos } from "@/registry/bases/base/blocks/videos-01/components/videos-01"
import { dictionary } from "@/registry/bases/base/blocks/videos-01/videos-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Videos dictionary={dictionary[locale]} lang={locale} />
}
