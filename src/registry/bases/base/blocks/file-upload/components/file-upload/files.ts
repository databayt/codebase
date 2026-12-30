export type RejectReason = "type" | "size" | "empty" | "count"

export type Limits = {
  /** Same syntax as the input's `accept`: ".pdf,image/*,text/csv". */
  accept?: string
  /** Bytes per file. */
  maxSize?: number
  maxFiles?: number
}

// Checked here as well as on the input, because a drop ignores `accept`.
export function matchesAccept(file: { name: string; type: string }, accept?: string) {
  const rules = (accept ?? "")
    .toLowerCase()
    .split(",")
    .map((rule) => rule.trim())
    .filter(Boolean)
  if (!rules.length) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule)
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1))
    return type === rule
  })
}

/** Split picked files into the ones to keep and the ones to turn away, with why. */
export function screenFiles<F extends { name: string; type: string; size: number }>(
  files: F[],
  kept: number,
  { accept, maxSize, maxFiles }: Limits
) {
  const accepted: F[] = []
  const rejected: { name: string; reason: RejectReason }[] = []
  for (const file of files) {
    const reason: RejectReason | null = !matchesAccept(file, accept)
      ? "type"
      : file.size === 0
        ? "empty"
        : maxSize !== undefined && file.size > maxSize
          ? "size"
          : maxFiles !== undefined && kept + accepted.length >= maxFiles
            ? "count"
            : null
    if (reason) rejected.push({ name: file.name, reason })
    else accepted.push(file)
  }
  return { accepted, rejected }
}

export function formatBytes(bytes: number, locale: string) {
  const [value, unit] =
    bytes >= 1024 ** 3
      ? [bytes / 1024 ** 3, "gigabyte"]
      : bytes >= 1024 ** 2
        ? [bytes / 1024 ** 2, "megabyte"]
        : [Math.max(bytes / 1024, bytes ? 0.1 : 0), "kilobyte"]
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit,
    maximumFractionDigits: 1,
  }).format(value)
}
