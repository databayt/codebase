import { cn } from "@/lib/utils"
import { Hero10Claim } from "@/registry/bases/base/blocks/hero-10/components/hero-10-claim"
import { Hero10Showcase } from "@/registry/bases/base/blocks/hero-10/components/hero-10-showcase"

export type Hero10Profile = { role: string; offer: string; tag: string }

export type Hero10Dictionary = {
  eyebrow: string
  title: string
  description: string
  claim: {
    label: string
    prefix: string
    placeholder: string
    button: string
    hint: string
    required: string
    /** `{handle}` is replaced with the chosen address. */
    success: string
  }
  profilesLabel: string
  pause: string
  profiles: Hero10Profile[]
}

/** Claim-your-link hero between two drifting columns of profile cards. */
export function Hero10({
  dictionary,
  lang,
  className,
  onClaim,
}: {
  dictionary: Hero10Dictionary
  lang: "en" | "ar"
  className?: string
  onClaim?: (handle: string) => void
}) {
  return (
    <section
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn("w-full overflow-hidden bg-muted/40 px-4", className)}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-[15rem_minmax(0,1fr)_15rem] lg:items-center lg:gap-x-10">
        <div className="col-span-2 flex flex-col items-center gap-5 pt-14 text-center lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:py-20">
          <p className="rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            {dictionary.eyebrow}
          </p>
          <h1 className="text-4xl font-bold text-balance md:text-6xl">
            {dictionary.title}
          </h1>
          <p className="max-w-xl text-pretty text-muted-foreground md:text-lg">
            {dictionary.description}
          </p>
          <Hero10Claim claim={dictionary.claim} onClaim={onClaim} />
        </div>
        <Hero10Showcase
          label={dictionary.profilesLabel}
          pause={dictionary.pause}
          profiles={dictionary.profiles}
        />
      </div>
    </section>
  )
}
