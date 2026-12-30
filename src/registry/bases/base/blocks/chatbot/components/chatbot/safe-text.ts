export type Inline =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | { type: "bold"; content: Inline[] }
  | { type: "link"; href: string; content: string }

export type Block =
  | { type: "paragraph"; lines: Inline[][] }
  | { type: "heading"; content: Inline[] }
  | { type: "list"; ordered: boolean; start: number; items: Inline[][] }
  | { type: "code"; text: string }

const SCHEMES = ["http", "https", "mailto"]
const PREFIXES = SCHEMES.map((s) => (s === "mailto" ? `${s}:` : `${s}://`))
const MAX_URL = 2000
const MAX_LABEL = 300
const TRAILING = ".,;:!?'*]}»،؛؟"

/** The address when it is a web or mail link, else null. */
export function safeHref(url: string): string | null {
  const lower = url.slice(0, 8).toLowerCase()
  if (url.length > MAX_URL || !PREFIXES.some((p) => lower.startsWith(p))) return null
  try {
    const parsed = new URL(url)
    return SCHEMES.includes(parsed.protocol.slice(0, -1)) ? parsed.href : null
  } catch {
    return null
  }
}

/** Where a bare address starting at `from` ends, without the punctuation that follows it. */
function urlEnd(text: string, from: number) {
  let end = from
  let open = 0
  for (; end < text.length && !/[\s<>"`]/.test(text[end]); end++) {
    if (text[end] === "(") open++
    else if (text[end] === ")") open--
  }
  while (end > from) {
    const last = text[end - 1]
    if (TRAILING.includes(last)) end--
    else if (last === ")" && open < 0) {
      end--
      open++
    } else break
  }
  return end
}

export function parseInline(text: string, inBold = false): Inline[] {
  const out: Inline[] = []
  // The next place of each closing mark is remembered, so a long run of openers
  // never searches the same stretch twice.
  const seen = new Map<string, number>()
  const find = (mark: string, from: number) => {
    let at = seen.get(mark)
    if (at === undefined || (at >= 0 && at < from)) {
      at = text.indexOf(mark, from)
      seen.set(mark, at)
    }
    return at
  }
  let plain = 0
  let i = 0
  const push = (node: Inline, next: number) => {
    if (i > plain) out.push({ type: "text", text: text.slice(plain, i) })
    out.push(node)
    plain = i = next
  }

  while (i < text.length) {
    const char = text[i]
    if (char === "`") {
      const end = find("`", i + 1)
      if (end > i + 1) {
        push({ type: "code", text: text.slice(i + 1, end) }, end + 1)
        continue
      }
    } else if (!inBold && char === "*" && text[i + 1] === "*") {
      const end = find("**", i + 2)
      if (end > i + 2) {
        push({ type: "bold", content: parseInline(text.slice(i + 2, end), true) }, end + 2)
        continue
      }
    } else if (char === "[") {
      const close = find("]", i + 1)
      if (close > i + 1 && close - i <= MAX_LABEL && text[close + 1] === "(") {
        const end = find(")", close + 2)
        const href = end > 0 && end - close <= MAX_URL ? safeHref(text.slice(close + 2, end)) : null
        if (href) {
          push({ type: "link", href, content: text.slice(i + 1, close) }, end + 1)
          continue
        }
      }
    } else if (char === "h" || char === "H" || char === "m" || char === "M") {
      const lower = text.slice(i, i + 8).toLowerCase()
      if (PREFIXES.some((p) => lower.startsWith(p))) {
        const end = urlEnd(text, i)
        const url = text.slice(i, end)
        const href = safeHref(url)
        if (href) push({ type: "link", href, content: url }, end)
        // Skipped as a whole, so it is not scanned again from inside.
        else i = Math.max(end, i + 1)
        continue
      }
    }
    i++
  }
  if (text.length > plain) out.push({ type: "text", text: text.slice(plain) })
  return out
}

/**
 * A small subset of Markdown, read into plain data. Answers are untrusted, so
 * everything here walks forward once: no pattern that can backtrack.
 */
export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = []
  const lines = source.split("\n")
  // Set while the next line may join the paragraph or list before it.
  let open: Block | null = null
  const add = (block: Block) => {
    blocks.push(block)
    open = block
  }

  for (let n = 0; n < lines.length; n++) {
    const line = lines[n].trim()
    if (line.startsWith("```")) {
      const code: string[] = []
      // An unclosed fence is normal while the answer is still arriving.
      while (++n < lines.length && !lines[n].trim().startsWith("```")) code.push(lines[n])
      add({ type: "code", text: code.join("\n") })
      open = null
      continue
    }
    if (!line) {
      open = null
      continue
    }
    const heading = /^#{1,6} /.exec(line)
    const item = /^(?:[-*•]|(\d{1,9})[.)]) /.exec(line)
    const last = open as Block | null
    if (heading) {
      add({ type: "heading", content: parseInline(line.slice(heading[0].length)) })
      open = null
    } else if (item) {
      const ordered = item[1] !== undefined
      const content = parseInline(line.slice(item[0].length))
      if (last?.type === "list" && last.ordered === ordered) last.items.push(content)
      else add({ type: "list", ordered, start: Number(item[1] ?? 1), items: [content] })
    } else if (last?.type === "paragraph") last.lines.push(parseInline(line))
    else add({ type: "paragraph", lines: [parseInline(line)] })
  }
  return blocks
}
