"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { CircleAlert, GripVertical, Loader2, Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

import {
  PIPELINE_BOARD_DICTIONARY,
  type PipelineBoardLang,
  type PipelineBoardStrings,
} from "./dictionary"
import { MoveMenu } from "./move-menu"
import { ReasonDialog } from "./reason-dialog"
import { useCardDrag } from "./use-card-drag"
import {
  usePipelineMoves,
  type MoveRequest,
  type MoveResult,
  type PipelineCard,
  type PipelineStage,
} from "./use-pipeline-moves"

export type PipelineBoardProps<C extends PipelineCard> = {
  stages: PipelineStage[]
  cards: C[]
  onMove: (move: MoveRequest) => Promise<MoveResult>
  /** Return false to leave a stage out of a card's menu. The server must still refuse the move. */
  canMove?: (card: C, stageId: string) => boolean
  /** The body of the panel that opens from a card's title. Without it, titles are plain text. */
  renderDetail?: (card: C) => React.ReactNode
  /** Defaults to the `[lang]` route param, then English. */
  lang?: PipelineBoardLang
  strings?: Partial<PipelineBoardStrings>
  className?: string
}

// Also folds accents, Arabic vowel marks and the hamza forms of alef.
const fold = (text: string) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase()

export function PipelineBoard<C extends PipelineCard>({
  stages,
  cards,
  onMove,
  canMove,
  renderDetail,
  lang,
  strings,
  className,
}: PipelineBoardProps<C>) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...PIPELINE_BOARD_DICTIONARY[locale], ...strings }
  const dir = locale === "ar" ? "rtl" : "ltr"

  const [query, setQuery] = React.useState("")
  const [picked, setPicked] = React.useState("")
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [asking, setAsking] = React.useState<{ cardId: string; to: string } | null>(null)
  const [said, setSaid] = React.useState("")
  const shown = stages.some((s) => s.id === picked) ? picked : stages[0]?.id

  const stageName = (id: string) => stages.find((s) => s.id === id)?.name ?? id
  const fill = (text: string, name: string, stage = "") =>
    // Functions, so a `$` in a card's title stays as typed.
    text.replace("{name}", () => name).replace("{stage}", () => stage)

  const moves = usePipelineMoves(cards, onMove, (cardId, stageId) => {
    const title = cards.find((c) => c.id === cardId)?.title ?? ""
    const message = fill(t.moved, title, stageName(stageId))
    // A repeat of the same text would not be read again.
    setSaid((last) => (last === message ? `${message}\u00a0` : message))
  })

  // A card changes column, so its menu button is new: find it again.
  const refocus = React.useRef<string | null>(null)
  const [moved, setMoved] = React.useState(0)
  const root = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const id = refocus.current
    if (!id) return
    // After the menu or dialog has finished returning focus.
    const timer = setTimeout(() => {
      refocus.current = null
      const button = [...(root.current?.querySelectorAll<HTMLElement>("[data-move]") ?? [])].find(
        (el) => el.dataset.move === id && el.offsetParent !== null
      )
      // On a phone the card has left the visible column.
      const tab = root.current?.querySelector<HTMLElement>("[data-tab][aria-pressed=true]")
      ;(button ?? tab)?.focus()
    }, 80)
    return () => clearTimeout(timer)
  }, [moved])

  function send(cardId: string, to: string, reason?: string) {
    refocus.current = cardId
    setMoved((n) => n + 1)
    moves.move(cardId, to, reason)
  }

  const targetsOf = (card: C) =>
    stages.filter((s) => s.id !== moves.stageOf(card) && (canMove?.(card, s.id) ?? true))

  function request(cardId: string, to: string) {
    const card = cards.find((c) => c.id === cardId)
    if (!card || !targetsOf(card).some((s) => s.id === to)) return
    if (stages.find((s) => s.id === to)?.reason) setAsking({ cardId, to })
    else send(cardId, to)
  }

  const { board, drag, handle } = useCardDrag(request)

  const wanted = fold(query.trim())
  const visible = wanted
    ? cards.filter((c) => fold([c.title, c.subtitle, ...(c.tags ?? [])].join("\n")).includes(wanted))
    : cards
  const count = (stage: string) => {
    const all = cards.filter((c) => moves.stageOf(c) === stage).length
    const found = visible.filter((c) => moves.stageOf(c) === stage).length
    return wanted ? `${found}/${all}` : String(all)
  }

  const open = cards.find((c) => c.id === openId)
  const askingCard = cards.find((c) => c.id === asking?.cardId)
  const menu = (card: C) => (
    <MoveMenu
      cardId={card.id}
      label={fill(t.move, card.title)}
      heading={t.moveTo}
      targets={targetsOf(card)}
      dir={dir}
      onPick={(to) => request(card.id, to)}
    />
  )

  return (
    <div
      ref={root}
      dir={dir}
      data-slot="pipeline-board"
      className={cn("flex w-full min-w-0 flex-col gap-3 text-start text-foreground", className)}
    >
      <span role="status" className="sr-only">
        {said}
      </span>

      <label className="relative block max-w-sm">
        <span className="sr-only">{t.search}</span>
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          placeholder={t.search}
          className="h-11 ps-9 text-base"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {wanted && !visible.length && <div className="text-sm text-muted-foreground">{t.noMatch}</div>}

      {moves.failures.map((failure) => {
        const title = cards.find((c) => c.id === failure.cardId)?.title ?? ""
        return (
          <div
            key={failure.cardId}
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 ps-3 text-sm text-destructive"
          >
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1 py-2 break-words">
              {fill(t.refused, title, stageName(failure.to))} {failure.error}
            </div>
            <Button
              type="button"
              variant="ghost"
              className="size-11"
              aria-label={t.dismiss}
              onClick={() => moves.dismiss(failure.cardId)}
            >
              <X aria-hidden />
            </Button>
          </div>
        )
      })}

      <div role="group" aria-label={t.stages} className="flex gap-2 overflow-x-auto py-1 md:hidden">
        {stages.map((stage) => (
          <button
            key={stage.id}
            type="button"
            data-tab={stage.id}
            aria-pressed={stage.id === shown}
            onClick={() => setPicked(stage.id)}
            className="min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {stage.name} <span className="tabular-nums opacity-70">{count(stage.id)}</span>
          </button>
        ))}
      </div>

      <div ref={board} role="region" aria-label={t.board} tabIndex={0} className="min-w-0 overflow-x-auto rounded-xl pb-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <div className="flex items-stretch gap-3">
          {stages.map((stage) => {
            const column = visible.filter((c) => moves.stageOf(c) === stage.id)
            return (
              <section
                key={stage.id}
                data-stage={stage.id}
                aria-label={stage.name}
                className={cn(
                  "flex w-full shrink-0 flex-col gap-2 rounded-xl border bg-muted/40 p-2 md:w-64",
                  stage.id !== shown && "max-md:hidden",
                  drag?.over === stage.id && "border-primary bg-muted"
                )}
              >
                <div className="flex items-center justify-between gap-2 px-1 max-md:hidden">
                  <h3 className="m-0 min-w-0 truncate text-sm font-semibold text-foreground">
                    {stage.name}
                  </h3>
                  <span className="rounded-full bg-background px-2 text-xs text-muted-foreground tabular-nums">
                    {count(stage.id)}
                  </span>
                </div>
                {!column.length && (
                  <div className="py-6 text-center text-sm text-muted-foreground">{t.emptyStage}</div>
                )}
                <ul className="m-0 flex min-h-8 flex-1 list-none flex-col gap-2 p-0">
                  {column.map((card) => (
                    <li
                      key={card.id}
                      data-card={card.id}
                      className={cn(
                        "m-0 flex items-start rounded-lg border bg-card",
                        drag?.id === card.id && "opacity-50"
                      )}
                    >
                      {targetsOf(card).length > 0 && (
                        <span
                          {...handle(card.id)}
                          aria-hidden
                          data-grip
                          className="flex h-11 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground max-md:hidden pointer-coarse:hidden"
                        >
                          <GripVertical className="size-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1 py-2 ps-2">
                        {renderDetail ? (
                          <button
                            type="button"
                            aria-label={fill(t.open, card.title)}
                            onClick={() => setOpenId(card.id)}
                            className="block max-w-full rounded text-start text-sm font-semibold break-words outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            <bdi>{card.title}</bdi>
                          </button>
                        ) : (
                          <div className="text-sm font-semibold break-words">
                            <bdi>{card.title}</bdi>
                          </div>
                        )}
                        {card.subtitle && (
                          <div className="text-xs break-words text-muted-foreground">{card.subtitle}</div>
                        )}
                        {!!card.tags?.length && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {card.tags.map((tag, i) => (
                              <span key={i} className="rounded-full bg-muted px-2 text-xs">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        {moves.saving(card.id) && (
                          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                            <Loader2 className="size-3 motion-safe:animate-spin" aria-hidden />
                            {t.saving}
                          </div>
                        )}
                      </div>
                      {menu(card)}
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      </div>

      {renderDetail && (
        <Sheet open={!!open} onOpenChange={(next) => !next && setOpenId(null)}>
          <SheetContent
            side={dir === "rtl" ? "left" : "right"}
            dir={dir}
            showCloseButton={false}
            aria-describedby={undefined}
          >
            {open && (
              <>
                <SheetHeader className="flex-row items-start gap-2 text-start">
                  <div className="min-w-0 flex-1">
                    <SheetTitle className="break-words">{open.title}</SheetTitle>
                    <div className="text-sm text-muted-foreground">
                      {fill(t.stage, "", stageName(moves.stageOf(open)))}
                    </div>
                  </div>
                  {menu(open)}
                  <Button
                    type="button"
                    variant="ghost"
                    className="size-11"
                    aria-label={t.close}
                    onClick={() => setOpenId(null)}
                  >
                    <X aria-hidden />
                  </Button>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{renderDetail(open)}</div>
              </>
            )}
          </SheetContent>
        </Sheet>
      )}

      {asking && askingCard && (
        <ReasonDialog
          title={fill(t.reasonTitle, askingCard.title, stageName(asking.to))}
          required={stages.find((s) => s.id === asking.to)?.reason === "required"}
          value={moves.reasonFor(asking.cardId, asking.to)}
          dir={dir}
          t={t}
          onChange={(text) => moves.keepReason(asking.cardId, asking.to, text)}
          onCancel={() => setAsking(null)}
          onConfirm={(reason) => {
            setAsking(null)
            send(asking.cardId, asking.to, reason || undefined)
          }}
        />
      )}
    </div>
  )
}
