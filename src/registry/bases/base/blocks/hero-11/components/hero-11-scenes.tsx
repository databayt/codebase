import { motion } from "framer-motion"

// Line drawings in currentColor: hills and sun, stacked blocks, orbits.
const scenes = [
  [
    "M20 300H380",
    "M40 300L140 150L220 260L270 200L360 300",
    "M300 60a36 36 0 1 0 .1 0",
    "M115 188L140 205L165 182",
  ],
  [
    "M20 340H380",
    "M70 340V220H170V340",
    "M170 340V140H270V340",
    "M270 340V260H340V340",
    "M195 175H245M195 215H245M195 255H245",
    "M220 140V80L265 100L220 118",
  ],
  [
    "M200 150a50 50 0 1 0 .1 0",
    "M200 90a110 110 0 1 0 .1 0",
    "M200 30a170 170 0 1 0 .1 0",
    "M90 200a12 12 0 1 0 .1 0",
    "M320 78a18 18 0 1 0 .1 0",
  ],
]

export function Hero11Scene({
  index,
  still,
  className,
}: {
  index: number
  still: boolean
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 400 400"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {scenes[index % scenes.length].map((d, i) => (
        <motion.path
          key={d}
          d={d}
          initial={still ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.3 + i * 0.15 }}
        />
      ))}
    </svg>
  )
}
