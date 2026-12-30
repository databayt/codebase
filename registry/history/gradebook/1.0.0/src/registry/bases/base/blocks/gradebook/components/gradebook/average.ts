export type Person = { id: string; name: string }
export type Assessment = {
  id: string
  title: string
  /** The most that can be scored, in whole hundredths: 2000 is 20. */
  max: number
  /** Its share of a person's average, a whole number compared with the others. */
  weight: number
}
export type Mark =
  | { kind: "score"; score: number }
  | { kind: "absent" }
  | { kind: "excused" }
export type MarkEntry = { personId: string; assessmentId: string; mark: Mark }

/*
 * The rules, for both averages:
 * - Absent counts as zero.
 * - Excused and not yet marked are left out, weight and all.
 * - Rounding is half up, once, at the end. No floating point is used.
 * - With nothing to count the answer is null, never zero.
 */

/** The hundredths a mark is worth, or null when it is left out. */
function counted(mark: Mark | undefined, max: number) {
  if (!mark || mark.kind === "excused") return null
  if (mark.kind === "absent") return 0
  return Number.isInteger(mark.score) && mark.score >= 0 && mark.score <= max ? mark.score : null
}

const roundHalfUp = (top: bigint, bottom: bigint) => {
  const two = BigInt(2)
  return Number((two * top + bottom) / (two * bottom))
}

/**
 * One person's weighted average as hundredths of a percent (8750 is 87.5%).
 * `marks[i]` belongs to `assessments[i]`.
 */
export function personAverage(assessments: Assessment[], marks: (Mark | undefined)[]) {
  let top = BigInt(0)
  let bottom = BigInt(1)
  let weights = BigInt(0)
  assessments.forEach(({ max, weight }, i) => {
    if (!Number.isSafeInteger(max) || max <= 0 || !Number.isSafeInteger(weight) || weight <= 0) return
    const score = counted(marks[i], max)
    if (score === null) return
    top = top * BigInt(max) + BigInt(weight) * BigInt(score) * bottom
    bottom *= BigInt(max)
    weights += BigInt(weight)
  })
  return weights ? roundHalfUp(top * BigInt(10000), bottom * weights) : null
}

/** The mean mark of one assessment, in hundredths. */
export function assessmentAverage(assessment: Assessment, marks: (Mark | undefined)[]) {
  const scores = marks.map((mark) => counted(mark, assessment.max)).filter((score): score is number => score !== null)
  if (!scores.length || assessment.max <= 0) return null
  const sum = scores.reduce((all, score) => all + BigInt(score), BigInt(0))
  return roundHalfUp(sum, BigInt(scores.length))
}
