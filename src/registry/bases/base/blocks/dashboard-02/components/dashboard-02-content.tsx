import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

type Status = "working" | "ready" | "waiting"

export type Dashboard02ContentDictionary = {
  summary: string
  stats: { label: string; value: number; note: string }[]
  listTitle: string
  statuses: Record<Status, string>
  repairs: { bike: string; task: string; status: Status }[]
}

const tones = { working: "secondary", ready: "default", waiting: "outline" } as const

/** Sample page for the shell; replace it by passing children. */
export function Dashboard02Content({
  title,
  dictionary,
  lang,
}: {
  title: string
  dictionary: Dashboard02ContentDictionary
  lang: "en" | "ar"
}) {
  const number = new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-arab" : "en")

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-bold md:text-3xl">{title}</h1>
        <p className="text-muted-foreground">{dictionary.summary}</p>
      </header>

      <ul className="grid gap-3 sm:grid-cols-3">
        {dictionary.stats.map((stat) => (
          <li key={stat.label}>
            <Card className="h-full">
              <CardContent className="flex flex-col gap-1">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-4xl font-bold tabular-nums">
                  {number.format(stat.value)}
                </p>
                <p className="text-xs text-muted-foreground">{stat.note}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{dictionary.listTitle}</h2>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {dictionary.repairs.map((repair) => (
            <li key={repair.bike} className="flex items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{repair.bike}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {repair.task}
                </p>
              </div>
              <Badge variant={tones[repair.status]}>
                {dictionary.statuses[repair.status]}
              </Badge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
