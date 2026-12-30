export type WizardDraft<T> = {
  values: T
  step: string
  skipped: string[]
}

/** Where an unfinished form is kept. Swap `localDraft` for your own server calls. */
export type WizardDraftStore<T> = {
  load: () => WizardDraft<T> | null | Promise<WizardDraft<T> | null>
  save: (draft: WizardDraft<T>) => unknown
  clear: () => unknown
}

/**
 * Keeps the draft in this browser. Anyone using the same browser can read it,
 * so don't use it for passwords, card numbers or health data.
 */
export function localDraft<T>(key: string): WizardDraftStore<T> {
  return {
    load() {
      try {
        const draft = JSON.parse(localStorage.getItem(key) ?? "null")
        return draft?.values && typeof draft.step === "string"
          ? { ...draft, skipped: Array.isArray(draft.skipped) ? draft.skipped : [] }
          : null
      } catch {
        return null
      }
    },
    save(draft) {
      try {
        localStorage.setItem(key, JSON.stringify(draft))
      } catch {
        // Private mode or a full quota: the form still works without a draft.
      }
    },
    clear() {
      try {
        localStorage.removeItem(key)
      } catch {}
    },
  }
}
