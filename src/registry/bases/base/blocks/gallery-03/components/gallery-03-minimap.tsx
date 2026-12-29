"use client"

import * as React from "react"
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion"

import { Drawing, type DrawingKind, type Scheme } from "@/registry/bases/base/blocks/gallery-03/components/gallery-03-drawing"

type Box = { id: string; kind: DrawingKind; label: string; top: number; left: number; width: number; height: number }

/** Sets which share of the column is on screen, from 0 to 1 at both edges. */
function mark(el: HTMLElement | null, top: MotionValue<number>, bottom: MotionValue<number>) {
  const r = el?.getBoundingClientRect()
  if (!r?.height) return
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  top.set(clamp(-r.top / r.height))
  bottom.set(clamp((window.innerHeight - r.top) / r.height))
}

/** The column of sheets, very small and to scale, with a frame on the part now in view. */
export function Minimap({
  column,
  scheme,
  label,
  onJump,
}: {
  column: React.RefObject<HTMLDivElement | null>
  scheme: Scheme
  label: string
  onJump: (id: string) => void
}) {
  const [map, setMap] = React.useState<{ ratio: number; boxes: Box[] } | null>(null)
  const top = useMotionValue(0)
  const bottom = useMotionValue(0)
  const frameTop = useTransform(top, (v) => `${v * 100}%`)
  const frameHeight = useTransform(() => `${(bottom.get() - top.get()) * 100}%`)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, "change", () => mark(column.current, top, bottom))

  React.useEffect(() => {
    const el = column.current!
    const measure = () => {
      const c = el.getBoundingClientRect()
      if (!c.height) return
      const boxes = [...el.querySelectorAll<HTMLElement>("[data-sheet]")].map((sheet) => {
        const r = sheet.getBoundingClientRect()
        return {
          id: sheet.dataset.sheet!,
          kind: sheet.dataset.kind as DrawingKind,
          label: sheet.dataset.label!,
          top: (r.top - c.top) / c.height,
          left: (r.left - c.left) / c.width,
          width: r.width / c.width,
          height: r.height / c.height,
        }
      })
      setMap({ ratio: c.width / c.height, boxes })
      mark(el, top, bottom)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [column, top, bottom])

  if (!map) return null
  const percent = (v: number) => `${v * 100}%`

  return (
    <nav aria-label={label} className="relative mx-auto" style={{ width: `min(6rem, ${map.ratio * 70}svh)`, aspectRatio: map.ratio }}>
      {map.boxes.map((box) => (
        <button
          key={box.id}
          type="button"
          aria-label={box.label}
          title={box.label}
          onClick={() => onJump(box.id)}
          className="absolute flex cursor-pointer items-center overflow-hidden rounded-xs border bg-card outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          style={{ top: percent(box.top), left: percent(box.left), width: percent(box.width), height: percent(box.height) }}
        >
          <Drawing scheme={scheme} kind={box.kind} />
        </button>
      ))}
      <motion.span
        aria-hidden="true"
        data-frame
        className="pointer-events-none absolute -inset-x-2 rounded-sm border-2 border-primary bg-primary/5"
        style={{ top: frameTop, height: frameHeight }}
      />
    </nav>
  )
}
