import {
  CompassIcon,
  HandshakeIcon,
  LightbulbIcon,
  QrCodeIcon,
  SparklesIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { MediaFrame } from "@/components/atom/media-frame"
import type { Brochure01Dictionary } from "@/registry/bases/base/blocks/brochure-01/components/brochure-01"
import {
  Brochure01Heading as Heading,
  Brochure01Panel as Panel,
  Brochure01Sheet as Sheet,
  Brochure01Tile as Tile,
  type Brochure01Tone,
} from "@/registry/bases/base/blocks/brochure-01/components/brochure-01-parts"

const icons: LucideIcon[] = [UsersIcon, CompassIcon, HandshakeIcon, LightbulbIcon]
const tones: Brochure01Tone[] = ["brand", "soft", "strong", "soft"]
const photo = "aspect-auto min-h-[30mm] flex-1 rounded-[4mm]"

type Props = { dictionary: Brochure01Dictionary; scale: number }

export function Brochure01Outside({ dictionary: d, scale }: Props) {
  return (
    <Sheet label={d.outside} scale={scale} folds={[97, 197]}>
      <Panel narrow>
        <Heading text={d.impact.title} />
        <ul className="flex flex-1 flex-col gap-[2.5mm]">
          {d.impact.items.map((text) => (
            <li key={text} className="flex-1">
              <Tile className="flex h-full items-center gap-[3mm] p-[3mm]">
                <SparklesIcon aria-hidden="true" className="size-[5mm] shrink-0" />
                <span>{text}</span>
              </Tile>
            </li>
          ))}
        </ul>
        <Tile tone="strong">
          <h3 className="text-[11pt] font-bold">{d.vision.title}</h3>
          <p>{d.vision.body}</p>
        </Tile>
      </Panel>

      <Panel>
        <Heading text={d.partner.title} className="text-[16pt]" />
        <p className="text-muted-foreground">{d.partner.body}</p>
        <h3 className="text-[11pt] font-bold">{d.partner.areasTitle}</h3>
        <ul className="flex flex-col gap-[1.5mm]">
          {d.partner.areas.map((area) => (
            <li key={area} className="rounded-[2.5mm] bg-muted px-[3.5mm] py-[1.5mm] font-medium">
              {area}
            </li>
          ))}
        </ul>
        <Tile tone="strong" className="mt-auto flex flex-col gap-[2mm]">
          <h3 className="text-[11pt] font-bold">{d.connect.title}</h3>
          <ul>
            {d.connect.lines.map((line) => (
              <li key={line}>
                <bdi>{line}</bdi>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-[3mm]">
            <span className="font-bold">{d.connect.scan}</span>
            <span className="rounded-[2.5mm] bg-background p-[1.5mm] text-foreground">
              <QrCodeIcon aria-hidden="true" className="size-[18mm]" strokeWidth={1.25} />
            </span>
          </div>
        </Tile>
      </Panel>

      <Panel className="order-first @3xl:order-none print:order-none">
        <Tile tone="strong" className="flex flex-col items-start gap-[5mm] p-[6mm]">
          <p className="font-heading text-[13pt] font-bold">{d.cover.name}</p>
          <span className="rounded-full bg-background px-[3.5mm] py-[1mm] text-[9pt] font-bold text-foreground">
            {d.cover.badge}
          </span>
          <Heading
            text={d.cover.headline}
            accent={d.cover.accent}
            className="text-[24pt]"
          />
          <p className="font-medium">{d.cover.kind}</p>
        </Tile>
        <MediaFrame className={cn(photo, "min-h-[50mm]")} />
      </Panel>
    </Sheet>
  )
}

function Cards({
  items,
  toned,
}: {
  items: Brochure01Dictionary["response"]["items"]
  toned?: boolean
}) {
  return (
    <ul className="flex flex-1 flex-col gap-[2.5mm]">
      {items.map((item, index) => {
        const Icon = icons[index % icons.length]
        return (
          <li key={item.title} className="flex-1">
            <Tile
              tone={toned ? tones[index % tones.length] : "soft"}
              className="flex h-full flex-col justify-center gap-[1mm] p-[3.5mm]"
            >
              <h3 className="flex items-center gap-[2.5mm] text-[10.5pt] leading-tight font-bold">
                <Icon aria-hidden="true" className="size-[5mm] shrink-0" />
                {item.title}
              </h3>
              <p className="text-[9pt]">{item.body}</p>
            </Tile>
          </li>
        )
      })}
    </ul>
  )
}

export function Brochure01Inside({ dictionary: d, scale }: Props) {
  return (
    <Sheet label={d.inside} scale={scale} folds={[100, 200]}>
      <Panel>
        <Tile tone="strong" className="flex flex-col gap-[2.5mm] p-[5mm]">
          <Heading text={d.story.title} accent={d.story.accent} />
          {d.story.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Tile>
        <Tile tone="brand">
          <p className="text-[11pt] font-bold">{d.story.quote}</p>
        </Tile>
        <MediaFrame className={photo} />
      </Panel>

      <Panel>
        <Heading text={d.response.title} accent={d.response.accent} />
        <Cards items={d.response.items} toned />
      </Panel>

      <Panel narrow>
        <Heading text={d.offers.title} accent={d.offers.accent} className="text-[16pt]" />
        <MediaFrame className="aspect-auto h-[30mm] shrink-0 rounded-[4mm]" />
        <p className="font-bold">{d.offers.lead}</p>
        <Cards items={d.offers.items} />
      </Panel>
    </Sheet>
  )
}
