const DELIMITERS = [",", ";", "\t"] as const

export type Delimiter = (typeof DELIMITERS)[number]

// Whichever splits the header line most, not counting what sits inside quotes.
function sniff(text: string): Delimiter {
  const counts = DELIMITERS.map(() => 0)
  let quoted = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    else if (!quoted) {
      if (char === "\n" || char === "\r") {
        if (counts.some(Boolean)) break
      }
      const at = DELIMITERS.indexOf(char as Delimiter)
      if (at >= 0) counts[at] += 1
    }
  }
  return DELIMITERS[counts.indexOf(Math.max(...counts))]
}

/**
 * RFC 4180 plus what spreadsheets really write. Blank lines are kept, so a
 * record's index matches its row number in a spreadsheet.
 * `unclosed` is the row where a quote was opened and never closed.
 */
export function parseCsv(input: string, delimiter?: Delimiter) {
  const text = input.replace(/^\uFEFF/, "")
  const by = delimiter ?? sniff(text)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  let wasQuoted = false
  let openedAt = 0

  const endCell = () => {
    row.push(cell)
    cell = ""
    wasQuoted = false
  }
  const endRow = () => {
    endCell()
    rows.push(row)
    row = []
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char !== '"') cell += char
      else if (text[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (char === '"' && !cell && !wasQuoted) {
      // A quote only opens at the start of a cell; elsewhere it is just text.
      quoted = wasQuoted = true
      openedAt = rows.length + 1
    } else if (char === by) endCell()
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++
      endRow()
    } else cell += char
  }
  if (cell || wasQuoted || row.length) endRow()

  return { rows, delimiter: by, unclosed: quoted ? openedAt : null }
}

// A spreadsheet runs a cell that starts like this as a formula.
const FORMULA = /^[=+\-@\t\r\n＝＋－＠]/

const guard = (value: string) =>
  FORMULA.test(value) && !/^-\d+([.,]\d+)?$/.test(value) ? `'${value}` : value

/** Takes the guard off again, so a downloaded file can be fixed and re-imported. */
export const unguard = (value: string) =>
  value.startsWith("'") && FORMULA.test(value.slice(1)) ? value.slice(1) : value

/** CSV text with a BOM, so Excel reads Arabic correctly. */
export function toCsv(rows: string[][]) {
  const cell = (value: string) => `"${guard(value).replaceAll('"', '""')}"`
  return "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n"
}

/**
 * Reads a file's bytes as text. `fallback` is for files that are not Unicode,
 * which is how older Excel saves CSV.
 */
export function decodeText(
  bytes: Uint8Array,
  fallback: string
): { text: string } | { error: "excel" | "binary" } {
  const [a, b] = bytes
  // .xlsx is a zip ("PK"); .xls has the old Office signature.
  if ((a === 0x50 && b === 0x4b && bytes[2] < 9) || (a === 0xd0 && b === 0xcf)) {
    return { error: "excel" }
  }
  let text: string
  if (a === 0xff && b === 0xfe) text = new TextDecoder("utf-16le").decode(bytes)
  else if (a === 0xfe && b === 0xff) text = new TextDecoder("utf-16be").decode(bytes)
  else {
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
    } catch {
      text = new TextDecoder(fallback).decode(bytes)
    }
  }
  return text.includes("\0") ? { error: "binary" } : { text }
}
