import { Dashboard02 } from "@/registry/bases/base/blocks/dashboard-02/components/dashboard-02"
import { dictionary } from "@/registry/bases/base/blocks/dashboard-02/dashboard-02-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Dashboard02 dictionary={dictionary[locale]} lang={locale} />
}
