export type QuizChoice = { id: string; text: string }

type QuestionBase = { id: string; prompt: string; points: number }

// There is no field for a correct answer: the browser must never hold one
// before the attempt is sent.
export type QuizQuestion =
  | (QuestionBase & { type: "single"; choices: QuizChoice[] })
  | (QuestionBase & { type: "multiple"; choices: QuizChoice[] })
  | (QuestionBase & { type: "truefalse" })
  | (QuestionBase & { type: "text" })
  | (QuestionBase & { type: "number" })

export type QuizData = {
  id: string
  title: string
  instructions?: string
  questions: QuizQuestion[]
}

/** A choice id, several choice ids, true or false, or typed text (a number too). */
export type QuizAnswer = string | string[] | boolean
export type QuizAnswers = Record<string, QuizAnswer>

export type QuizOutcome = {
  status: "right" | "wrong" | "waiting"
  /** Points given. Leave out while a person still has to mark it. */
  points?: number
  explanation?: string
}
/** What the server answers once the attempt is in. */
export type QuizResult = {
  score: number
  maxScore: number
  questions: Record<string, QuizOutcome>
}

export type QuizSaveRequest = {
  quizId: string
  /** Only what changed. `null` means the answer was cleared. */
  answers: Record<string, QuizAnswer | null>
}
export type QuizSaveResult = { ok: true } | { ok: false; error?: string }

export type QuizSubmitRequest = {
  quizId: string
  /** Every answer, so nothing depends on the last save having arrived. */
  answers: QuizAnswers
  /** The same on every retry: a repeat must return the first result. */
  idempotencyKey: string
  reason: "manual" | "time"
}
export type QuizSubmitResult = { ok: true; result: QuizResult } | { ok: false; error?: string }

/**
 * A typed number as plain digits with a dot ("١٢٫٥" is "12.5"), or "" when it
 * is not one.
 */
export function numberText(raw: string) {
  // "1,250" is 1250 to some and 1.25 to others: ask again, do not guess.
  if (/^[-−]?(?![0٠۰]*,)\p{Nd}+,\p{Nd}{3}$/u.test(raw.trim().slice(0, 30))) return ""
  let out = ""
  let digits = 0
  let dot = false
  for (const char of raw.trim().slice(0, 30)) {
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
      out += digit
      digits++
    } else if ((char === "-" || char === "−") && !out) out = "-"
    else if ((char === "." || char === "," || char === "٫") && !dot) {
      dot = true
      out += "."
    } else return ""
  }
  if (!digits) return ""
  return out.endsWith(".") ? out.slice(0, -1) : out
}

/** The answer as it is sent, or null when the question counts as unanswered. */
export function answerToSend(question: QuizQuestion, value?: QuizAnswer): QuizAnswer | null {
  switch (question.type) {
    case "single":
      return question.choices.some((c) => c.id === value) ? (value as string) : null
    case "multiple": {
      const picked = Array.isArray(value)
        ? question.choices.filter((c) => value.includes(c.id)).map((c) => c.id)
        : []
      return picked.length ? picked : null
    }
    case "truefalse":
      return typeof value === "boolean" ? value : null
    case "text":
      return typeof value === "string" && value.trim() ? value : null
    case "number":
      return (typeof value === "string" && numberText(value)) || null
  }
}
