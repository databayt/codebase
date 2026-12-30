export type CellValue = string | number | boolean | Date | null | undefined

export type ExportColumn<T> = {
  /** Read from the row when there is no `value`. */
  key: string
  header: string
  value?: (row: T) => CellValue
}

const two = (n: number) => String(n).padStart(2, "0")

// Local time in a form every spreadsheet sorts and reads the same way.
function formatDate(date: Date) {
  if (Number.isNaN(date.getTime())) return ""
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
  return date.getHours() || date.getMinutes()
    ? `${day} ${two(date.getHours())}:${two(date.getMinutes())}`
    : day
}

export type Cell = { text: string; number: boolean }

/** Turns rows into the cells both the file and the printed table show. */
export function toTable<T>(
  columns: ExportColumn<T>[],
  rows: T[],
  words: { yes: string; no: string }
): Cell[][] {
  return rows.map((row) =>
    columns.map((column) => {
      const value = column.value
        ? column.value(row)
        : ((row as Record<string, unknown>)[column.key] as CellValue)
      if (typeof value === "number") {
        return { text: Number.isFinite(value) ? String(value) : "", number: true }
      }
      const text =
        value instanceof Date
          ? formatDate(value)
          : typeof value === "boolean"
            ? words[value ? "yes" : "no"]
            : String(value ?? "")
      return { text, number: false }
    })
  )
}
