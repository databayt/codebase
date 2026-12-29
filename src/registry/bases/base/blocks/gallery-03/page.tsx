import { ProjectBook } from "@/registry/bases/base/blocks/gallery-03/components/gallery-03"
import { dictionary } from "@/registry/bases/base/blocks/gallery-03/gallery-03-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <ProjectBook dictionary={dictionary[locale]} lang={locale} />
}
