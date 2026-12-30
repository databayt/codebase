export type SettingsValue = string | number | boolean | null

export type SettingsOption = { value: string; label: string }

export type UploadResult = { ok: true; url: string } | { ok: false; error?: string }

type Common = {
  /** The key of the value. */
  id: string
  label: string
  description?: string
  /** A reason: the field is shown but cannot be changed. */
  readOnly?: string
}

export type SettingsField =
  | (Common & { type: "text"; required?: boolean; maxLength?: number })
  | (Common & { type: "textarea"; required?: boolean; maxLength?: number })
  | (Common & { type: "number"; required?: boolean; min?: number; max?: number })
  | (Common & { type: "switch" })
  | (Common & { type: "choice"; options: SettingsOption[] })
  /** Each option's value is any CSS colour. */
  | (Common & { type: "color"; options: SettingsOption[] })
  | (Common & { type: "image"; accept?: string; upload: (file: File) => Promise<UploadResult> })

export type SettingsSection = {
  id: string
  title: string
  description?: string
  fields: SettingsField[]
}

export type SettingsSaveRequest = {
  /** Only what the user changed. */
  changes: Record<string, SettingsValue>
  /** What each of those was when the user changed it, to refuse a stale write. */
  previous: Record<string, SettingsValue>
}

export type SettingsSaveResult =
  | { ok: true }
  | { ok: false; error?: string; errors?: Record<string, string> }

export type DangerAction = {
  id: string
  label: string
  description: string
  /** What the user must type before it runs. */
  phrase: string
  /** A reason: the action is shown but cannot be run. */
  disabled?: string
  run: () => Promise<{ ok: true } | { ok: false; error?: string }>
}
