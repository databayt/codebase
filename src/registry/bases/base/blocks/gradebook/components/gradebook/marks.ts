import type { Assessment, Mark, Person } from "./average"

export const keyOf = (personId: string, assessmentId: string) => `${personId}\u0000${assessmentId}`

/** 1250 is "12.5". */
export function hundredthsText(value: number) {
  const digits = String(value).padStart(3, "0")
  const fraction = digits.slice(-2)
  const whole = digits.slice(0, -2)
  if (fraction === "00") return whole
  return `${whole}.${fraction[1] === "0" ? fraction[0] : fraction}`
}

const ABSENT = ["a", "abs", "absent", "غ", "غائب"]
const EXCUSED = ["e", "exc", "excused", "ع", "معفى", "معفي"]

export type MarkProblem = "notNumber" | "decimals" | "tooHigh"
export type Parsed = { mark: Mark | null; problem?: never } | { mark?: never; problem: MarkProblem }

/** What was typed or pasted. Empty means not marked. */
export function parseMark(raw: string, max: number): Parsed {
  const text = raw.trim().toLowerCase()
  if (!text) return { mark: null }
  if (ABSENT.includes(text)) return { mark: { kind: "absent" } }
  if (EXCUSED.includes(text)) return { mark: { kind: "excused" } }
  if (text.length > 12) return { problem: "notNumber" }
  let whole = ""
  let fraction: string | null = null
  for (const char of text) {
    const code = char.charCodeAt(0)
    const digit =
      code >= 48 && code <= 57
        ? code - 48
        : code >= 0x660 && code <= 0x669
          ? code - 0x660
          : code >= 0x6f0 && code <= 0x6f9
            ? code - 0x6f0
            : -1
    if (digit >= 0) {
      if (fraction === null) whole += digit
      else fraction += digit
    } else if ((char === "." || char === "," || char === "٫") && fraction === null) fraction = ""
    else return { problem: "notNumber" }
  }
  if (!whole && !fraction) return { problem: "notNumber" }
  if ((fraction?.length ?? 0) > 2) return { problem: "decimals" }
  const score = Number(whole) * 100 + Number((fraction ?? "").padEnd(2, "0"))
  return score > max ? { problem: "tooHigh" } : { mark: { kind: "score", score } }
}

export const sameMark = (a: Mark | null, b: Mark | null) =>
  a === b ||
  (!!a && !!b && a.kind === b.kind && (a.kind !== "score" || a.score === (b as typeof a).score))

export type PastePlan = {
  changes: { person: Person; assessment: Assessment; mark: Mark }[]
  refused: { person: Person; assessment: Assessment; text: string; problem: MarkProblem }[]
  outside: number
}

export const MAX_PASTE = 20_000

/**
 * A block copied from a spreadsheet, laid from the cell it was pasted into.
 * Blank cells leave what is there. Null when it is a single value or too big.
 */
export function planPaste(
  raw: string,
  row: number,
  column: number,
  people: Person[],
  assessments: Assessment[],
  current: (key: string) => Mark | null
): PastePlan | "tooBig" | null {
  if (raw.length > MAX_PASTE) return "tooBig"
  const lines = raw.split("\n").map((line) => (line.endsWith("\r") ? line.slice(0, -1) : line))
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  if (lines.length < 2 && !lines[0]?.includes("\t")) return null
  const plan: PastePlan = { changes: [], refused: [], outside: 0 }
  lines.forEach((line, i) => {
    line.split("\t").forEach((text, j) => {
      if (!text.trim()) return
      const person = people[row + i]
      const assessment = assessments[column + j]
      if (!person || !assessment) return void plan.outside++
      const { mark, problem } = parseMark(text, assessment.max)
      if (problem) plan.refused.push({ person, assessment, text: text.trim().slice(0, 20), problem })
      else if (mark && !sameMark(mark, current(keyOf(person.id, assessment.id)))) {
        plan.changes.push({ person, assessment, mark })
      }
    })
  })
  return plan
}
