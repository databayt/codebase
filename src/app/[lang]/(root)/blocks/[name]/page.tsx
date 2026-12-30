import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary } from "@/components/local/dictionaries";
import type { Locale } from "@/components/local/config";
import { BlockDisplay } from "@/components/docs/block-display";
import { blockRegistry } from "@/components/root/block/registry";
import { getInstallableBlocks } from "@/lib/blocks";

// Installable blocks read their source files, which exist only at build time.
export const dynamic = "force-static";
export const dynamicParams = false;

async function getInstallable(name: string) {
  return (await getInstallableBlocks()).find((item) => item.name === name);
}

interface BlockPageProps {
  params: Promise<{ lang: Locale; name: string }>;
}

export async function generateMetadata({ params }: BlockPageProps) {
  const { name } = await params;
  const block = blockRegistry[name] ?? (await getInstallable(name));

  if (!block) {
    return { title: "Block Not Found" };
  }

  return {
    title: block.title,
    description: block.description,
  };
}

export async function generateStaticParams() {
  const installable = (await getInstallableBlocks()).map((item) => item.name);
  return [...Object.keys(blockRegistry), ...installable].map((name) => ({
    name,
  }));
}

export default async function BlockPage({ params }: BlockPageProps) {
  const { lang, name } = await params;

  const installable = await getInstallable(name);
  if (installable) {
    return (
      <div className="px-responsive py-10 lg:px-0">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">{installable.title}</h1>
          <Link
            href={`/${lang}/atoms/${name}`}
            className="mt-2 inline-block text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {lang === "ar" ? "التثبيت وطريقة الاستخدام" : "Installation and usage"}
          </Link>
        </div>
        <BlockDisplay name={name} />
      </div>
    );
  }

  const dictionary = await getDictionary(lang);

  const block = blockRegistry[name];

  if (!block) {
    notFound();
  }

  const BlockComponent = block.component;

  return (
    <div className="container py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{block.title}</h1>
        <p className="mt-2 text-muted-foreground">{block.description}</p>
      </div>

      <BlockComponent dictionary={dictionary} lang={lang} />
    </div>
  );
}
