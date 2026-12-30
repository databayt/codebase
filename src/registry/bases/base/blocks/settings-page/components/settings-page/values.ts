import type { SettingsField, SettingsValue } from "./types"

/** A typed number, in Western, Arabic or Persian digits; NaN when it is not one. */
export function parseNumber(raw: string) {
  const text = raw.trim()
  if (!text) return null
  if (text.length > 24) return NaN
  // "1,250" is 1250 to some and 1.25 to others: ask again, do not guess.
  if (/^-?(?![0٠۰]*,)\p{Nd}+,\p{Nd}{3}$/u.test(text)) return NaN
  let plain = ""
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code >= 0x660 && code <= 0x669) plain += code - 0x660
    else if (code >= 0x6f0 && code <= 0x6f9) plain += code - 0x6f0
    else if (char === "\u066b" || char === ",") plain += "."
    else if ((code >= 48 && code <= 57) || char === "." || char === "-") plain += char
    else return NaN
  }
  const value = Number(plain)
  return Number.isFinite(value) ? value : NaN
}

/** What a control holds, as the value that would be saved. */
export const valueOf = (field: SettingsField, held: SettingsValue): SettingsValue =>
  field.type === "number" && typeof held === "string" ? parseNumber(held) : held

export type Problem = "required" | "number" | "min" | "max"

export function problemOf(field: SettingsField, value: SettingsValue): Problem | null {
  if (field.type === "number") {
    if (value === null) return field.required ? "required" : null
    if (Number.isNaN(value)) return "number"
    if (field.min !== undefined && (value as number) < field.min) return "min"
    if (field.max !== undefined && (value as number) > field.max) return "max"
    return null
  }
  if (field.type === "text" || field.type === "textarea") {
    return field.required && !String(value ?? "").trim() ? "required" : null
  }
  return null
}

/** Nothing set reads the same whether it is null, missing or empty. */
export const equal = (a: SettingsValue | undefined, b: SettingsValue | undefined) =>
  Object.is(a ?? "", b ?? "")
