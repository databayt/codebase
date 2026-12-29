import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Theme01Dictionary } from "@/registry/bases/base/blocks/theme-01/components/theme-01"
import type { Theme01Mode } from "@/registry/bases/base/blocks/theme-01/theme-01-presets"

/** Scoped sample UI: the tokens live on this element only, never on the document. */
export function Theme01Preview({
  copy,
  tokens,
  mode,
}: {
  copy: Theme01Dictionary["preview"]
  tokens: Record<string, string>
  mode: Theme01Mode
}) {
  return (
    <div
      role="region"
      aria-label={copy.label}
      style={{ ...tokens, colorScheme: mode }}
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-background p-4 text-foreground md:p-6",
        mode === "dark" && "dark"
      )}
    >
      <div className="flex flex-wrap gap-2">
        <Badge>{copy.badges[0]}</Badge>
        <Badge variant="secondary">{copy.badges[1]}</Badge>
        <Badge variant="outline">{copy.badges[2]}</Badge>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{copy.title}</CardTitle>
          <CardDescription>{copy.description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Label htmlFor="theme-01-email">{copy.fieldLabel}</Label>
          <Input
            id="theme-01-email"
            type="email"
            dir="ltr"
            placeholder="name@example.com"
            className="h-11"
          />
          <div className="flex flex-wrap gap-2">
            <Button className="h-11 px-5">{copy.primary}</Button>
            <Button variant="secondary" className="h-11 px-5">
              {copy.secondary}
            </Button>
            <Button variant="outline" className="h-11 px-5">
              {copy.outline}
            </Button>
          </div>
        </CardContent>
      </Card>
      <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
        {copy.note}
      </p>
    </div>
  )
}
