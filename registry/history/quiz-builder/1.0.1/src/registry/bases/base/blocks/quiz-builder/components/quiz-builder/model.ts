export type QuestionType = "single" | "multiple" | "truefalse" | "text" | "number"
export const QUESTION_TYPES: QuestionType[] = ["single", "multiple", "truefalse", "text", "number"]

export type DraftChoice = { id: string; text: string }

type QuestionBase = { id: string; prompt: string; points: number; explanation: string }

export type DraftQuestion =
  | (QuestionBase & { type: "single"; choices: DraftChoice[]; correctChoiceIds: string[] })
  | (QuestionBase & { type: "multiple"; choices: DraftChoice[]; correctChoiceIds: string[] })
  | (QuestionBase & { type: "truefalse"; correct: boolean | null })
  | (QuestionBase & { type: "text"; acceptedAnswers: string[] })
  /** Plain digits with a dot once published. A draft keeps what was typed. */
  | (QuestionBase & { type: "number"; correctNumber: string })

export type QuizDraft = {
  id?: string
  status: "draft" | "published"
  title: string
  instructions: string
  timeLimitMinutes: number | null
  questions: DraftQuestion[]
}

export const MAX_QUESTIONS = 100
export const MAX_CHOICES = 10

/*
 * What the editor holds. A question keeps the fields of every type, so changing
 * the type and changing back loses nothing.
 */
export type FormQuestion = {
  id: string
  type: QuestionType
  prompt: string
  points: string
  explanation: string
  choices: DraftChoice[]
  correctChoiceIds: string[]
  correct: boolean | null
  acceptedAnswers: string[]
  correctNumber: string
}
export type QuizForm = {
  id?: string
  status: QuizDraft["status"]
  title: string
  instructions: string
  minutes: string
  questions: FormQuestion[]
}

// randomUUID is missing on plain http.
export const newKey = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

/** Plain digits with a dot ("١٢٫٥" is "12.5"), or "" when it is not a number. */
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

/** A whole number from 1 to `max`, or 0. */
function whole(raw: string, max: number) {
  const value = Number(numberText(raw))
  return Number.isInteger(value) && value >= 1 && value <= max ? value : 0
}

export function emptyQuestion(type: QuestionType): FormQuestion {
  return {
    id: newKey(),
    type,
    prompt: "",
    points: "1",
    explanation: "",
    choices: type === "single" || type === "multiple" ? [{ id: newKey(), text: "" }, { id: newKey(), text: "" }] : [],
    correctChoiceIds: [],
    correct: null,
    acceptedAnswers: [""],
    correctNumber: "",
  }
}

export function changeType(question: FormQuestion, type: QuestionType): FormQuestion {
  const next = { ...question, type }
  if (type !== "single" && type !== "multiple") return next
  if (!next.choices.length) next.choices = emptyQuestion(type).choices
  if (type === "single") next.correctChoiceIds = next.correctChoiceIds.slice(0, 1)
  return next
}

/** A copy with its own ids; the correct marks follow the new choice ids. */
export function duplicate(question: FormQuestion): FormQuestion {
  const ids = new Map(question.choices.map((c) => [c.id, newKey()]))
  return {
    ...question,
    id: newKey(),
    choices: question.choices.map((c) => ({ id: ids.get(c.id)!, text: c.text })),
    correctChoiceIds: question.correctChoiceIds.flatMap((id) => ids.get(id) ?? []),
    acceptedAnswers: [...question.acceptedAnswers],
  }
}

export function toForm(quiz: QuizDraft): QuizForm {
  return {
    id: quiz.id,
    status: quiz.status,
    title: quiz.title,
    instructions: quiz.instructions,
    minutes: quiz.timeLimitMinutes ? String(quiz.timeLimitMinutes) : "",
    questions: quiz.questions.map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      points: q.points ? String(q.points) : "",
      explanation: q.explanation,
      choices: "choices" in q ? q.choices.map((c) => ({ id: c.id, text: c.text })) : [],
      correctChoiceIds: "correctChoiceIds" in q ? [...q.correctChoiceIds] : [],
      correct: q.type === "truefalse" ? q.correct : null,
      acceptedAnswers: q.type === "text" && q.acceptedAnswers.length ? [...q.acceptedAnswers] : [""],
      correctNumber: q.type === "number" ? q.correctNumber : "",
    })),
  }
}

export function toData(form: QuizForm, publish: boolean): QuizDraft {
  return {
    id: form.id,
    status: publish ? "published" : "draft",
    title: form.title,
    instructions: form.instructions,
    timeLimitMinutes: whole(form.minutes, 1440) || null,
    questions: form.questions.map((q): DraftQuestion => {
      const base = { id: q.id, prompt: q.prompt, points: whole(q.points, 1000), explanation: q.explanation }
      const choices = { choices: q.choices, correctChoiceIds: q.correctChoiceIds }
      if (q.type === "single") return { ...base, type: "single", ...choices }
      if (q.type === "multiple") return { ...base, type: "multiple", ...choices }
      if (q.type === "truefalse") return { ...base, type: "truefalse", correct: q.correct }
      if (q.type === "text") {
        return { ...base, type: "text", acceptedAnswers: q.acceptedAnswers.filter((a) => a.trim()) }
      }
      return { ...base, type: "number", correctNumber: publish ? numberText(q.correctNumber) : q.correctNumber }
    }),
  }
}

/**
 * What a save would keep, without the id and status, to tell whether two forms
 * say the same. Fields kept only for another question type do not count; a
 * number that cannot be read does, because it was not saved.
 */
export function contentOf(form: QuizForm) {
  const kept = toForm(toData(form, false))
  return JSON.stringify([
    kept.title,
    kept.instructions,
    kept.minutes || form.minutes.trim(),
    kept.questions.map((q, i) => ({
      ...q,
      points: q.points || form.questions[i].points.trim(),
      correctNumber: numberText(q.correctNumber) || q.correctNumber.trim(),
    })),
  ])
}

export type IssueCode =
  | "title"
  | "noQuestions"
  | "minutes"
  | "prompt"
  | "points"
  | "fewChoices"
  | "emptyChoice"
  | "sameChoice"
  | "noCorrect"
  | "noTruth"
  | "noAccepted"
  | "badNumber"
/** `index` is the question, or -1 for the quiz itself. */
export type Issue = { index: number; code: IssueCode }

/** What stops the quiz from being published. A draft needs none of this. */
export function validate(form: QuizForm): Issue[] {
  const issues: Issue[] = []
  const add = (code: IssueCode, index = -1) => issues.push({ index, code })
  if (!form.title.trim()) add("title")
  if (form.minutes.trim() && !whole(form.minutes, 1440)) add("minutes")
  if (!form.questions.length) add("noQuestions")
  form.questions.forEach((q, i) => {
    if (!q.prompt.trim()) add("prompt", i)
    if (!whole(q.points, 1000)) add("points", i)
    if (q.type === "single" || q.type === "multiple") {
      const texts = q.choices.map((c) => c.text.trim())
      if (texts.length < 2) add("fewChoices", i)
      if (texts.some((text) => !text)) add("emptyChoice", i)
      if (new Set(texts.filter(Boolean)).size < texts.filter(Boolean).length) add("sameChoice", i)
      const marked = q.choices.filter((c) => q.correctChoiceIds.includes(c.id)).length
      if (!marked || (q.type === "single" && marked > 1)) add("noCorrect", i)
    }
    if (q.type === "truefalse" && q.correct === null) add("noTruth", i)
    if (q.type === "text" && !q.acceptedAnswers.some((a) => a.trim())) add("noAccepted", i)
    if (q.type === "number" && !numberText(q.correctNumber)) add("badNumber", i)
  })
  return issues
}
