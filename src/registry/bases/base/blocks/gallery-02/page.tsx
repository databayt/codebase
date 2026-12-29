import { PinnedGallery } from "@/registry/bases/base/blocks/gallery-02/components/gallery-02"
import { dictionary } from "@/registry/bases/base/blocks/gallery-02/gallery-02-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <PinnedGallery dictionary={dictionary[locale]} lang={locale} />
}
