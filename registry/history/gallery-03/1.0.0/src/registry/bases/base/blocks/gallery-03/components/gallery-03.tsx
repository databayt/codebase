"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { motion, useScroll } from "framer-motion"
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Drawing, isWide, type DrawingKind, type Scheme } from "@/registry/bases/base/blocks/gallery-03/components/gallery-03-drawing"
import { Minimap } from "@/registry/bases/base/blocks/gallery-03/components/gallery-03-minimap"

export type Project = {
  id: string
  scheme: Scheme
  name: string
  kind: string
  summary: string
  facts: { label: string; value: string }[]
  groups: {
    title: string
    note: string
    sheets: { id: string; drawing: DrawingKind; title: string; caption: string }[]
  }[]
}

export type ProjectBookDictionary = {
  back: string
  scrollDown: string
  next: string
  mapLabel: string
  /** `{number}` and `{title}` are replaced. */
  jumpTo: string
  /** `{current}` and `{total}` are replaced. */
  position: string
  projects: Project[]
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** A studio's project book: a full-height title sheet, the drawings in one column, and the next project at the end. */
export function ProjectBook({
  dictionary,
  lang,
  className,
  onBack,
  onNext,
}: {
  dictionary: ProjectBookDictionary
  lang: "en" | "ar"
  className?: string
  onBack?: () => void
  onNext?: (project: Project) => void
}) {
  const [index, setIndex] = React.useState(0)
  const [turned, setTurned] = React.useState(false)
  const root = React.useRef<HTMLElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const column = React.useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end end"] })

  const { projects } = dictionary
  const project = projects[index]
  const following = projects[(index + 1) % projects.length]
  const number = new Intl.NumberFormat(lang === "ar" ? "ar-u-nu-arab" : "en")
  const sheets = project.groups.flatMap((g) => g.sheets)

  const bring = (selector: string, block: ScrollLogicalPosition) =>
    root.current!.querySelector(selector)!.scrollIntoView({ block, behavior: calm() ? "instant" : "smooth" })

  const scrollDown = () => {
    bring("[data-drawings]", "start")
    column.current!.focus({ preventScroll: true })
  }

  const turn = () => {
    flushSync(() => {
      setIndex((index + 1) % projects.length)
      setTurned(true)
    })
    root.current!.scrollIntoView({ block: "start", behavior: "instant" })
    heading.current!.focus({ preventScroll: true })
    onNext?.(following)
  }

  return (
    <article ref={root} dir={lang === "ar" ? "rtl" : "ltr"} className={cn("relative bg-background", className)}>
      <div className="sticky top-0 z-20 bg-background">
        <div className="flex h-14 items-center justify-between gap-3 px-3 md:px-6">
          <Button type="button" variant="ghost" size="lg" onClick={onBack} className="h-11">
            <ArrowLeftIcon className="rtl:rotate-180" />
            {dictionary.back}
          </Button>
          <p aria-hidden="true" className="hidden truncate text-sm font-medium sm:block">{project.name}</p>
          <p className="shrink-0 px-2 text-sm text-muted-foreground tabular-nums">
            {dictionary.position.replace("{current}", number.format(index + 1)).replace("{total}", number.format(projects.length))}
          </p>
        </div>
        <div aria-hidden="true" className="h-0.5 bg-border">
          <motion.div data-progress className="h-full origin-left bg-primary rtl:origin-right" style={{ scaleX: scrollYProgress }} />
        </div>
      </div>

      <motion.div
        key={project.id}
        initial={turned ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="motion-reduce:!opacity-100"
      >
        <header className="flex min-h-[calc(100svh-3.625rem)] flex-col gap-6 px-5 py-6 md:px-10 md:py-8">
          <div className="grid gap-3 md:grid-cols-[1.4fr_1fr] md:items-end md:gap-10">
            <div>
              <p className="text-sm text-muted-foreground">{project.kind}</p>
              <h1 ref={heading} tabIndex={-1} className="mt-2 font-heading text-4xl font-semibold tracking-tight text-balance outline-none md:text-6xl lg:text-7xl rtl:leading-snug rtl:tracking-normal">
                {project.name}
              </h1>
            </div>
            <p className="max-w-md leading-relaxed text-pretty text-muted-foreground md:text-lg">{project.summary}</p>
          </div>

          <div className="relative flex min-h-48 flex-1 items-center justify-center overflow-hidden rounded-2xl border bg-card p-2 md:p-6">
            {/* Drafting paper. */}
            <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-size-[2rem_2rem] opacity-50" />
            {/* On a narrow screen the empty ends of the sheet are cropped so the building stays large. */}
            <div className="absolute inset-y-0 -inset-x-[3%] flex items-center md:inset-6">
              <Drawing scheme={project.scheme} kind="elevation" className="h-full" />
            </div>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-stretch">
            <dl className="grid flex-1 grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border md:grid-cols-4">
              {project.facts.map((fact) => (
                <div key={fact.label} className="bg-background px-4 py-3">
                  <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                  <dd className="mt-1 text-sm font-medium">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <Button type="button" size="lg" onClick={scrollDown} className="h-12 rounded-xl px-5 md:h-auto">
              {dictionary.scrollDown}
              <ArrowDownIcon />
            </Button>
          </div>
        </header>

        <div data-drawings className="scroll-mt-14 border-t bg-muted/40 px-5 py-12 md:px-10 md:py-20 lg:grid lg:grid-cols-[7rem_minmax(0,48rem)_7rem] lg:justify-center lg:gap-10">
          <div ref={column} tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-col gap-20 outline-none lg:col-start-2 lg:row-start-1">
            {project.groups.map((group) => (
              <section key={group.title} aria-label={group.title}>
                <h2 className="font-heading text-2xl font-semibold">{group.title}</h2>
                <p className="mt-1 max-w-lg text-muted-foreground">{group.note}</p>
                <div className="mt-6 grid gap-8 sm:grid-cols-2">
                  {group.sheets.map((sheet) => {
                    const n = number.format(sheets.indexOf(sheet) + 1)
                    const wide = isWide(sheet.drawing)
                    return (
                      <figure key={sheet.id} className={cn(wide && "sm:col-span-2", group.sheets.length === 1 && "sm:col-span-2")}>
                        <div
                          data-sheet={sheet.id}
                          data-kind={sheet.drawing}
                          data-label={dictionary.jumpTo.replace("{number}", n).replace("{title}", sheet.title)}
                          className="scroll-mt-20 overflow-hidden rounded-lg border bg-card shadow-sm"
                        >
                          <Drawing scheme={project.scheme} kind={sheet.drawing} title={sheet.title} />
                        </div>
                        <figcaption className="mt-3 flex gap-3 text-sm">
                          <span className="font-medium tabular-nums">{n}</span>
                          <span>
                            <span className="font-medium">{sheet.title}</span>
                            <span className="block text-muted-foreground">{sheet.caption}</span>
                          </span>
                        </figcaption>
                      </figure>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
          <div className="hidden lg:col-start-3 lg:row-start-1 lg:block">
            <div className="sticky top-24">
              <Minimap column={column} scheme={project.scheme} label={dictionary.mapLabel} onJump={(id) => bring(`[data-sheet="${id}"]`, "center")} />
            </div>
          </div>
        </div>

        <div className="border-t px-5 py-16 md:py-24">
          <button
            type="button"
            data-next
            onClick={turn}
            className="group mx-auto flex w-full max-w-3xl cursor-pointer flex-col overflow-hidden rounded-2xl border bg-card text-start outline-none transition-colors hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="block w-full overflow-hidden border-b bg-muted/40 px-6 pt-6">
              <Drawing scheme={following.scheme} kind="elevation" className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
            </span>
            <span className="flex items-center justify-between gap-4 p-5 md:p-7">
              <span>
                <span className="block text-sm text-muted-foreground">{dictionary.next}</span>
                <span className="mt-1 block font-heading text-2xl font-semibold md:text-3xl">{following.name}</span>
              </span>
              <ArrowRightIcon aria-hidden="true" className="size-6 shrink-0 rtl:rotate-180" />
            </span>
          </button>
        </div>
      </motion.div>
    </article>
  )
}
