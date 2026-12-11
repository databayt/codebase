import { Contact } from "@/registry/bases/base/blocks/contact-02/components/contact-02"
import { dictionary } from "@/registry/bases/base/blocks/contact-02/contact-02-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return <Contact dictionary={dictionary[locale]} lang={locale} />
}
