import { Library01 } from "@/registry/bases/base/blocks/library-01/components/library-01"
import { dictionary } from "@/registry/bases/base/blocks/library-01/library-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Library01 dictionary={dictionary[locale]} lang={locale} />
}
