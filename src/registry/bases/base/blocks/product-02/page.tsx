import { Product02 } from "@/registry/bases/base/blocks/product-02/components/product-02"
import { dictionary } from "@/registry/bases/base/blocks/product-02/product-02-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Product02 dictionary={dictionary[locale]} lang={locale} />
}
