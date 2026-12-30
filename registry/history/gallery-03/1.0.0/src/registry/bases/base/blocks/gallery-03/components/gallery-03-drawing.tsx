import * as React from "react"

import { cn } from "@/lib/utils"

/* Line drawings in the text colour, so they follow the theme and stay sharp at any size. */

export type Scheme = "court" | "pavilion" | "workshop"
export type DrawingKind = "site" | "ground" | "upper" | "elevation" | "section" | "detail"

const WIDE: DrawingKind[] = ["ground", "upper", "elevation"]
export const isWide = (kind: DrawingKind) => WIDE.includes(kind)

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

const Tree = ({ x, y, r = 16 }: { x: number; y: number; r?: number }) => (
  <g strokeWidth="1">
    <circle cx={x} cy={y} r={r} className="fill-chart-2/20" />
    <circle cx={x} cy={y} r={r * 0.55} strokeDasharray="3 3" />
    <circle cx={x} cy={y} r="1.5" />
  </g>
)

const Standing = ({ x, y }: { x: number; y: number }) => (
  <g className="fill-current">
    <circle cx={x} cy={y - 34} r="4" />
    <path d={`M${x - 5} ${y - 28}h10l-2 15h-1l1 13h-3l-1-11-1 11h-3l1-13h-1z`} />
  </g>
)

/** Where the walls run, on an 800 x 300 sheet. */
const WALLS: Record<Scheme, { outer: string; inner: string; doors: [number, number][] }> = {
  court: {
    outer: "M150 40H650V260H150Z M300 100H500V200H300Z",
    inner: "M300 40V100 M500 40V100 M300 200V260 M500 200V260 M150 150H300 M500 150H650",
    doors: [[300, 150], [500, 150], [380, 200], [200, 150]],
  },
  pavilion: {
    outer: "M110 80H690V220H110Z",
    inner: "M250 80V220 M560 80V140 M560 180V220",
    doors: [[250, 130], [560, 140], [355, 220]],
  },
  workshop: {
    outer: "M130 50H670V250H130Z",
    inner: "M310 50V250 M490 50V250 M130 180H310",
    doors: [[310, 100], [490, 100], [200, 180], [580, 250]],
  },
}

function Plan({ scheme, upper }: { scheme: Scheme; upper?: boolean }) {
  const { outer, inner, doors } = WALLS[scheme]
  return (
    <g>
      <path d={outer} fillRule="evenodd" className="fill-muted" stroke="none" />
      <path d={outer} strokeWidth="7" />
      <path d={inner} strokeWidth="4" />
      {doors.map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y}h32a32 32 0 0 1-32 32z`} strokeWidth="1" className="fill-card" />
      ))}
      {scheme === "court" && !upper && <Tree x={430} y={150} r={34} />}
      {scheme === "court" && range(8).map((i) => <path key={i} d={`M${520 + i * 14} 215v35`} strokeWidth="1" />)}
      {scheme === "pavilion" && (
        <>
          {range(9).flatMap((i) => [64, 236].map((y) => <rect key={`${i}-${y}`} x={118 + i * 70} y={y - 4} width="8" height="8" className="fill-current" />))}
          <circle cx="410" cy="150" r={upper ? 34 : 52} strokeWidth="4" />
          <circle cx="410" cy="150" r="18" strokeWidth="1" />
        </>
      )}
      {scheme === "workshop" &&
        range(3).map((i) => <rect key={i} x={340 + (upper ? 180 : 0)} y={100 + i * 45} width="110" height="22" strokeWidth="1.5" />)}
      {upper && range(10).map((i) => <path key={i} d={`M${170 + i * 9} ${scheme === "pavilion" ? 92 : 62}v46`} strokeWidth="1" />)}
      {/* Dimension string and north point. */}
      <g strokeWidth="1">
        <path d="M110 284H690 M110 278v12 M300 278v12 M500 278v12 M690 278v12" />
        <circle cx="745" cy="60" r="18" />
        <path d="M745 34L753 66L745 60L737 66Z" className="fill-current" />
      </g>
    </g>
  )
}

const windows = (x: number, y: number, count: number, step: number, w: number, h: number) =>
  range(count).map((i) => (
    <g key={`${x}-${y}-${i}`} strokeWidth="1.2">
      <rect x={x + i * step} y={y} width={w} height={h} className="fill-muted" />
      <path d={`M${x + i * step + w / 2} ${y}v${h}`} />
    </g>
  ))

/** The front of each building, standing on a ground line at y = 245. */
function Front({ scheme }: { scheme: Scheme }) {
  return (
    <g>
      {scheme === "court" && (
        <>
          <path d="M160 245V95H330V245 M470 245V120H640V245" className="fill-card" />
          <path d="M330 170H470V245H330Z" className="fill-muted" />
          <path d="M150 95H340 M460 120H650" strokeWidth="6" />
          {windows(185, 118, 4, 36, 18, 38)}
          {windows(185, 192, 2, 90, 46, 36)}
          {windows(495, 142, 3, 46, 26, 34)}
          {windows(495, 200, 3, 46, 26, 45)}
          <path d="M385 245V200a15 15 0 0 1 30 0V245" className="fill-card" />
          <Tree x={400} y={135} r={30} />
        </>
      )}
      {scheme === "pavilion" && (
        <>
          <path d="M150 140H650V245H150Z" className="fill-muted" strokeWidth="1" />
          {range(16).map((i) => <path key={i} d={`M${165 + i * 31.5} 140V245`} strokeWidth="1" />)}
          {range(7).map((i) => <path key={i} d={`M${130 + i * 90} 128V245`} strokeWidth="5" />)}
          <path d="M100 126L400 110L700 126V136H100Z" className="fill-card" />
          <path d="M340 110V84H460V110" className="fill-card" />
        </>
      )}
      {scheme === "workshop" && (
        <>
          <path d="M130 245V140L310 70V140L490 70V140L670 70V245Z" className="fill-card" />
          <path d="M310 80V140 M490 80V140 M670 80V140" strokeWidth="7" className="text-chart-1" />
          {range(26).map((i) => <path key={i} d={`M${144 + i * 20.5} 148V200`} strokeWidth="1" />)}
          {windows(160, 185, 1, 0, 120, 60)}
          {windows(340, 185, 1, 0, 120, 60)}
          {windows(520, 185, 1, 0, 120, 60)}
        </>
      )}
      <path d="M40 245H760" strokeWidth="3" />
      {range(36).map((i) => <path key={i} d={`M${60 + i * 20} 247l-10 12`} strokeWidth="1" />)}
      <Standing x={100} y={245} />
      <Standing x={690} y={245} />
      <Tree x={728} y={188} r={28} />
      <path d="M728 216V245" />
    </g>
  )
}

function Cut({ scheme }: { scheme: Scheme }) {
  const roof = {
    court: "M70 225V70 M60 70H160 M150 70V225 M250 225V70 M240 70H340 M330 70V225",
    pavilion: "M50 92L200 70L350 92 M90 90V225 M310 90V225 M150 225V180H250V225",
    workshop: "M70 225V120L170 65V120L270 65V120L330 95V225",
  }[scheme]
  return (
    <g>
      <path d="M20 225H380V262H20Z" className="fill-muted" strokeWidth="1" />
      <path d={roof} strokeWidth="7" />
      {scheme === "court" && (
        <>
          <path d="M70 150H105 M250 150H330" strokeWidth="6" />
          <Tree x={200} y={125} r={26} />
          <path d="M200 151V225" />
        </>
      )}
      {scheme === "workshop" && <path d="M75 150H190" strokeWidth="6" />}
      {/* The stair climbs inside whichever wall holds the upper floor. */}
      {scheme !== "pavilion" &&
        range(8).map((i) => <path key={i} d={`M${(scheme === "court" ? 77 : 190) + i * 8} ${150 + i * 9.4}h8v9.4`} strokeWidth="1.5" />)}
      <path d="M20 225H380" strokeWidth="3" />
      <path d="M40 40V225 M34 40h12 M34 150h12 M34 225h12" strokeWidth="1" />
      <Standing x={scheme === "court" ? 215 : 135} y={225} />
      <Standing x={285} y={225} />
    </g>
  )
}

/** Where the roof meets the wall, drawn large. */
function Junction({ scheme }: { scheme: Scheme }) {
  const lean = { court: 0, pavilion: 18, workshop: 48 }[scheme]
  return (
    <g>
      <path d={`M60 ${90 + lean}L340 90V118L60 ${118 + lean}Z`} className="fill-muted" />
      <path d={`M48 ${74 + lean}L352 74`} strokeWidth="5" />
      <rect x="140" y={118 + lean * 0.8} width="34" height={150 - lean * 0.8} className="fill-card" />
      <rect x="184" y={118 + lean * 0.6} width="56" height={150 - lean * 0.6} />
      {range(9).map((i) => <path key={i} d={`M184 ${180 + i * 10}l56-20`} strokeWidth="1" />)}
      <path d="M250 150V268" strokeWidth="1.5" strokeDasharray="6 4" />
      <g strokeWidth="1">
        {[[157, 210, 70, 228], [212, 200, 320, 180], [290, 82, 330, 40]].map(([x1, y1, x2, y2], i) => (
          <React.Fragment key={i}>
            <path d={`M${x1} ${y1}L${x2} ${y2}`} />
            <circle cx={x1} cy={y1} r="3" className="fill-current" />
            <circle cx={x2} cy={y2} r="10" className="fill-card" />
            <circle cx={x2} cy={y2} r="3" />
          </React.Fragment>
        ))}
      </g>
      <path d="M40 268H360" strokeWidth="3" />
    </g>
  )
}

function Site({ scheme }: { scheme: Scheme }) {
  return (
    <g>
      <path d="M0 236H400 M0 272H400 M46 0V236" strokeWidth="1" />
      <path d="M10 254H390" strokeWidth="1" strokeDasharray="10 8" />
      <path d="M70 30H370V212H70Z" strokeWidth="1" strokeDasharray="4 4" />
      {scheme === "court" && <path d="M130 70H290V180H130Z M180 105H240V145H180Z" fillRule="evenodd" className="fill-chart-1/40" />}
      {scheme === "pavilion" && <path d="M125 100H310V155H125Z" className="fill-chart-1/40" />}
      {scheme === "workshop" && (
        <>
          <path d="M120 80H310V175H120Z M183 80V175 M246 80V175" className="fill-chart-1/40" />
          {range(5).map((i) => <path key={i} d={`M330 ${40 + i * 14}q10-6 20 0t20 0`} strokeWidth="1" />)}
        </>
      )}
      {[[95, 55], [95, 100], [95, 185], [335, 185], [300, 45], [345, 140]].map(([x, y]) => <Tree key={`${x}-${y}`} x={x} y={y} r={scheme === "pavilion" ? 19 : 14} />)}
      <path d="M205 212V236" strokeWidth="1.5" strokeDasharray="3 3" />
    </g>
  )
}

export function Drawing({
  scheme,
  kind,
  title,
  className,
}: {
  scheme: Scheme
  kind: DrawingKind
  /** Leave out where the drawing is decoration. */
  title?: string
  className?: string
}) {
  const wide = isWide(kind)
  return (
    <svg
      viewBox={wide ? "0 0 800 300" : "0 0 400 300"}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={cn("block h-auto w-full text-foreground", className)}
    >
      {kind === "site" && <Site scheme={scheme} />}
      {kind === "ground" && <Plan scheme={scheme} />}
      {kind === "upper" && <Plan scheme={scheme} upper />}
      {kind === "elevation" && <Front scheme={scheme} />}
      {kind === "section" && <Cut scheme={scheme} />}
      {kind === "detail" && <Junction scheme={scheme} />}
    </svg>
  )
}
