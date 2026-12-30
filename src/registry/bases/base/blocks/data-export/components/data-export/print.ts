import type { Cell } from "./table"

export type PrintData = {
  title: string
  /** The line under the title: date and row count. */
  meta: string
  dir: "ltr" | "rtl"
  lang: string
  headers: string[]
  rows: Cell[][]
}

const STYLE = `
@page { margin: 14mm; }
body { margin: 0; font: 11pt/1.5 system-ui, sans-serif; color: black; background: white; }
h1 { margin: 0; font-size: 16pt; }
p { margin: 0 0 12px; font-size: 9pt; color: dimgray; }
table { width: 100%; border-collapse: collapse; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th, td { border: 1px solid silver; padding: 4px 8px; text-align: start; vertical-align: top;
  white-space: pre-wrap; overflow-wrap: break-word; }
th { background: whitesmoke; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
`

/** Built from nodes and text only, so a value can never turn into markup. */
export function buildPrintDocument(doc: Document, data: PrintData) {
  const add = (parent: Node, tag: string, text?: string) => {
    const node = doc.createElement(tag)
    if (text !== undefined) node.textContent = text
    parent.appendChild(node)
    return node
  }
  doc.title = data.title
  doc.documentElement.dir = data.dir
  doc.documentElement.lang = data.lang
  add(doc.head, "style", STYLE)
  add(doc.body, "h1", data.title)
  add(doc.body, "p", data.meta)
  const table = add(doc.body, "table")
  const head = add(add(table, "thead"), "tr")
  data.headers.forEach((header) => add(add(head, "th"), "bdi", header))
  const body = add(table, "tbody")
  for (const row of data.rows) {
    const tr = add(body, "tr")
    // bdi keeps a phone number or a Latin name readable inside an Arabic table.
    for (const cell of row) add(add(tr, "td"), "bdi", cell.text)
  }
}

/**
 * Prints from a hidden frame, so the page itself is left alone. Returns a function
 * that removes the frame; call it before the next print and on unmount.
 */
export function printTable(data: PrintData) {
  const frame = document.createElement("iframe")
  frame.title = data.title
  frame.tabIndex = -1
  frame.setAttribute("aria-hidden", "true")
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;opacity:0"
  const remove = () => frame.remove()

  // Listening before it is attached: the load can fire at once.
  frame.addEventListener("load", () => {
    const view = frame.contentWindow
    if (!view) return
    buildPrintDocument(view.document, data)
    const before = document.activeElement as HTMLElement | null
    const restore = () => before?.focus()
    // Not removed on a timer: some browsers print after print() returns.
    view.addEventListener("afterprint", () => {
      setTimeout(() => {
        remove()
        restore()
      })
    })
    view.focus()
    view.print()
    restore()
  })
  document.body.appendChild(frame)
  return remove
}
