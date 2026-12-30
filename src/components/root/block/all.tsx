import { Blocks } from "lucide-react"
import Card from "@/components/atom/card"
import { blocks } from "./config"
import { StarterKit, OnboardingIcon, NotificationIcon, MDXIcon, ShieldIcon, StripeIcon } from "@/components/atom/icons"
import type { Locale } from '@/components/local/config'
import { getInstallableBlocks } from '@/lib/blocks'

const iconMap = {
  StarterKit,
  OnboardingIcon,
  NotificationIcon,
  MDXIcon,
  ShieldIcon,
  StripeIcon,
}

interface BlocksPageProps {
  lang?: Locale
}

export default async function BlocksPage({ lang = 'en' }: BlocksPageProps) {
  const installable = await getInstallableBlocks()

  return (
    <div className="grid grid-cols-1 gap-4 py-12 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {installable.map((block) => (
        <Card
          key={block.name}
          id={block.name}
          title={block.title ?? block.name}
          description={block.description ?? ""}
          icon={<Blocks className="size-8" strokeWidth={1.5} />}
          className="[&_p]:line-clamp-3"
          href={`/${lang}/blocks/${block.name}`}
        />
      ))}
      {blocks.map((block) => {
        const IconComponent = iconMap[block.icon as keyof typeof iconMap]
        return (
          <Card
            key={block.id}
            id={block.id}
            title={block.title}
            description={block.description}
            icon={IconComponent ? <IconComponent className={block.iconFill ? "fill-current" : ""} /> : null}
            href={`/${lang}${block.href}`}
          />
        )
      })}
    </div>
  )
}