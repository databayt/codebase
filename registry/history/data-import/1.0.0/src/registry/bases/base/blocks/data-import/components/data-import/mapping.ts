import { unguard } from "./csv"

export type ImportField = {
  key: string
  label: string
  /** Other header names to match, in any language. */
  aliases?: string[]
  required?: boolean
  /** A message when the value is wrong. Runs on non-empty values only. */
  validate?: (value: string, values: Record<string, string>) => string | null | undefined
}

export type ImportRecord = { row: number; cells: string[] }

export type ImportRow = { row: number; values: Record<string, string> }

export type CheckedRow = ImportRow & { errors: { key: string; message: string }[] }

/** Field key to column index. A field left out has no column. */
export type Mapping = Record<string, number>

// Ignores case, spacing, punctuation and the ways Arabic is commonly mistyped.
export function normalizeHeader(header: string) {
  return header
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, "")
}

export function autoMatch(headers: string[], fields: ImportField[]) {
  const names = headers.map(normalizeHeader)
  const mapping: Mapping = {}
  const taken = new Set<number>()
  const match = (field: ImportField, wanted: string[]) => {
    if (field.key in mapping) return
    const set = new Set(wanted.map(normalizeHeader).filter(Boolean))
    const at = names.findIndex((name, i) => !taken.has(i) && set.has(name))
    if (at < 0) return
    mapping[field.key] = at
    taken.add(at)
  }
  // Every exact name first, so one field's alias cannot take another's column.
  fields.forEach((field) => match(field, [field.key, field.label]))
  fields.forEach((field) => match(field, field.aliases ?? []))
  return mapping
}

export function checkRows(
  records: ImportRecord[],
  fields: ImportField[],
  mapping: Mapping,
  required: string
): CheckedRow[] {
  return records.map(({ row, cells }) => {
    const values: Record<string, string> = {}
    for (const { key } of fields) {
      values[key] = unguard((cells[mapping[key]] ?? "").trim()).trim()
    }
    const errors: CheckedRow["errors"] = []
    for (const field of fields) {
      const value = values[field.key]
      let message: string | null | undefined
      if (!value) message = field.required ? required.replace("{field}", field.label) : null
      else message = field.validate?.(value, values)
      if (message) errors.push({ key: field.key, message })
    }
    return { row, values, errors }
  })
}
