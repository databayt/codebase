import { Product01 } from "@/registry/bases/base/blocks/product-01/components/product-01"
import { dictionary } from "@/registry/bases/base/blocks/product-01/product-01-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Product01 dictionary={dictionary[locale]} lang={locale} />
}
