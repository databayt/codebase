import { Team02 } from "@/registry/bases/base/blocks/team-02/components/team-02"
import { dictionary } from "@/registry/bases/base/blocks/team-02/team-02-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Team02 dictionary={dictionary[locale]} lang={locale} />
}
