"use client"

import * as React from "react"

import type { WizardDraftStore } from "./draft"

export type WizardResult = { ok: true } | { ok: false; error?: string }
export type WizardErrors = Record<string, string>

/** Any object with zod's `safeParse` shape, so zod 3 and zod 4 both fit. */
export type WizardSchema = {
  safeParse: (values: unknown) => {
    success: boolean
    error?: { issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }> }
  }
}

export type WizardFields<T> = {
  values: T
  errors: WizardErrors
  set: <K extends keyof T>(key: K, value: T[K]) => void
}

export type WizardStep<T> = {
  id: string
  title: string
  description?: string
  /** An optional step gets a Skip button. A skipped step is neither checked nor saved. */
  optional?: boolean
  /** Checked when the user moves forward, and again before finishing. */
  schema?: WizardSchema
  render: (fields: WizardFields<T>) => React.ReactNode
}

export type UseFormWizardOptions<T> = {
  steps: WizardStep<T>[]
  initialValues: T
  /** Runs in the background while the next step is already on screen. */
  onSaveStep?: (stepId: string, values: T) => Promise<WizardResult>
  onComplete: (values: T, info: { skipped: string[] }) => Promise<WizardResult>
  draft?: WizardDraftStore<T>
}

function check<T>(step: WizardStep<T>, values: T): WizardErrors {
  const result = step.schema?.safeParse(values)
  const errors: WizardErrors = {}
  if (!result || result.success) return errors
  for (const issue of result.error?.issues ?? []) {
    errors[issue.path.map(String).join(".")] ??= issue.message
  }
  return errors
}

const isEmpty = (errors: WizardErrors) => Object.keys(errors).length === 0

async function settle(job: () => Promise<WizardResult>): Promise<WizardResult> {
  try {
    return await job()
  } catch {
    return { ok: false }
  }
}

/**
 * The wizard's logic without any markup.
 *
 * - Next shows the next step at once; the save runs behind it.
 * - Saves run one at a time, in the order the user made them.
 * - A failed save brings its step back, with everything typed still there.
 * - Finishing re-checks every step and waits for every save.
 */
export function useFormWizard<T extends object>({
  steps,
  initialValues,
  onSaveStep,
  onComplete,
  draft,
}: UseFormWizardOptions<T>) {
  const [values, setValues] = React.useState(initialValues)
  const [index, setIndex] = React.useState(0)
  const [furthest, setFurthest] = React.useState(0)
  const [errors, setErrors] = React.useState<WizardErrors>({})
  // Counts refused moves, so the view can focus the first bad field each time.
  const [refused, setRefused] = React.useState(0)
  const [skipped, setSkipped] = React.useState<string[]>([])
  const [failure, setFailure] = React.useState<{ kind: "save" | "submit"; message?: string } | null>(null)
  const [pending, setPending] = React.useState(0)
  const [savedOnce, setSavedOnce] = React.useState(false)
  const [status, setStatus] = React.useState<"editing" | "submitting" | "done">("editing")
  const [ready, setReady] = React.useState(!draft)

  // Steps holding something the server doesn't have yet.
  const dirty = React.useRef(new Set(steps.map((step) => step.id)))
  const failures = React.useRef(new Map<string, string | undefined>())
  const queue = React.useRef<Promise<unknown>>(Promise.resolve())
  const touched = React.useRef(false)
  const submitting = React.useRef(false)
  const draftStore = React.useRef(draft)

  const step = steps[index]
  const isLast = index === steps.length - 1

  React.useEffect(() => {
    const store = draftStore.current
    if (!store) return
    let cancelled = false
    Promise.resolve()
      .then(() => store.load())
      .catch(() => null)
      .then((found) => {
        if (cancelled) return
        if (found) {
          const at = Math.max(0, steps.findIndex(({ id }) => id === found.step))
          setValues({ ...initialValues, ...found.values })
          setSkipped(found.skipped)
          setIndex(at)
          setFurthest(at)
        }
        setReady(true)
      })
    return () => {
      cancelled = true
    }
    // The draft is read once; later prop changes must not overwrite typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    const store = draftStore.current
    if (!store || !ready || status !== "editing" || !touched.current) return
    const timer = setTimeout(() => {
      Promise.resolve(store.save({ values, step: step.id, skipped })).catch(() => {})
    }, 300)
    return () => clearTimeout(timer)
  }, [values, step.id, skipped, ready, status])

  // Closing the tab mid-save would lose the step the user just left.
  React.useEffect(() => {
    if (!pending) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [pending])

  function show(next: number, nextErrors: WizardErrors = {}) {
    setIndex(next)
    setFurthest((far) => Math.max(far, next))
    setErrors(nextErrors)
    setFailure(null)
    if (!isEmpty(nextErrors)) setRefused((n) => n + 1)
  }

  /** Go back to the first step whose save failed. True when there was one. */
  function revealFailure() {
    const at = steps.findIndex(({ id }) => failures.current.has(id))
    if (at < 0) return false
    show(at)
    setFailure({ kind: "save", message: failures.current.get(steps[at].id) })
    return true
  }

  function save(target: WizardStep<T>) {
    if (!onSaveStep || !dirty.current.has(target.id)) return
    dirty.current.delete(target.id)
    failures.current.delete(target.id)
    setPending((n) => n + 1)
    queue.current = queue.current.then(async () => {
      const result = await settle(() => onSaveStep(target.id, values))
      setPending((n) => n - 1)
      if (result.ok) return setSavedOnce(true)
      dirty.current.add(target.id)
      failures.current.set(target.id, result.error)
      // While finishing, `complete` reveals it after the last save.
      if (!submitting.current) revealFailure()
    })
  }

  function set<K extends keyof T>(key: K, value: T[K]) {
    touched.current = true
    dirty.current.add(step.id)
    setValues((current) => ({ ...current, [key]: value }))
    setSkipped((ids) => (ids.includes(step.id) ? ids.filter((id) => id !== step.id) : ids))
    setErrors((current) => {
      const name = String(key)
      const rest = Object.entries(current).filter(([k]) => k !== name && !k.startsWith(`${name}.`))
      return rest.length === Object.keys(current).length ? current : Object.fromEntries(rest)
    })
  }

  /** Check and save the current step. False when it has errors. */
  function leave() {
    if (skipped.includes(step.id)) return true
    const found = check(step, values)
    if (!isEmpty(found)) {
      setErrors(found)
      setRefused((n) => n + 1)
      return false
    }
    save(step)
    return true
  }

  async function complete(skippedIds: string[]) {
    if (submitting.current) return
    const active = steps.filter(({ id }) => !skippedIds.includes(id))
    for (const item of active) {
      const found = check(item, values)
      if (!isEmpty(found)) return show(steps.indexOf(item), found)
    }
    submitting.current = true
    setStatus("submitting")
    setFailure(null)
    active.forEach(save)
    await queue.current
    const failed = revealFailure()
    const result = failed ? null : await settle(() => onComplete(values, { skipped: skippedIds }))
    submitting.current = false
    if (!result?.ok) {
      setStatus("editing")
      if (result) setFailure({ kind: "submit", message: result.error })
      return
    }
    setStatus("done")
    Promise.resolve(draftStore.current?.clear()).catch(() => {})
  }

  function next() {
    touched.current = true
    if (isLast) {
      if (leave()) void complete(skipped)
    } else if (leave()) {
      show(index + 1)
    }
  }

  function skip() {
    if (!step.optional) return
    touched.current = true
    const ids = [...new Set([...skipped, step.id])]
    failures.current.delete(step.id)
    setSkipped(ids)
    if (isLast) void complete(ids)
    else show(index + 1)
  }

  /** Jump to a step already reached. Going forward checks and saves this one first. */
  function goTo(target: number) {
    if (target === index || target < 0 || target > furthest || submitting.current) return
    if (target < index || leave()) show(target)
  }

  return {
    values,
    errors,
    refused,
    set,
    step,
    index,
    furthest,
    isLast,
    skipped,
    failure,
    status,
    ready,
    isSaving: pending > 0,
    isSaved: savedOnce && pending === 0,
    next,
    back: () => goTo(index - 1),
    skip,
    goTo,
  }
}
