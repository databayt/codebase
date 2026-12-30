import type { Cell } from "./table"

// A spreadsheet runs a cell that starts like this as a formula.
const FORMULA = /^[=+\-@\t\r\n＝＋－＠]/

const guard = (value: string) =>
  FORMULA.test(value) && !/^-\d+([.,]\d+)?$/.test(value) ? `'${value}` : value

const quote = (value: string) => `"${value.replaceAll('"', '""')}"`

/**
 * CSV text with a BOM, so Excel reads Arabic correctly. Text cells that would run
 * as formulas get a leading quote mark; real numbers are left as they are.
 */
export function toCsv(headers: string[], rows: Cell[][], delimiter = ",") {
  const lines = [
    headers.map((header) => quote(guard(header))),
    ...rows.map((row) =>
      row.map((cell) => quote(cell.number ? cell.text : guard(cell.text)))
    ),
  ]
  return "\uFEFF" + lines.map((line) => line.join(delimiter)).join("\r\n") + "\r\n"
}

export function downloadCsv(csv: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = `${fileName.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
