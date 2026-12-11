import { Header } from "@/registry/bases/base/blocks/header-07/components/header-07"
import { dictionary } from "@/registry/bases/base/blocks/header-07/header-07-dictionary"

export default async function Page({
  params,
}: {
  params?: Promise<{ lang?: string }>
}) {
  const { lang } = (await params) ?? {}
  const locale = lang === "ar" ? "ar" : "en"
  return (
    <div className="flex min-h-svh flex-col">
      <Header dictionary={dictionary[locale]} lang={locale} />
      <main className="flex-1">
        {[0, 1, 2].map((i) => (
          <section
            key={i}
            className="flex min-h-svh items-center justify-center p-6"
          >
            <div className="h-full min-h-[60svh] w-full max-w-5xl rounded-2xl bg-muted/40" />
          </section>
        ))}
      </main>
    </div>
  )
}
