const DAY = 24 * 60
// Durations are whole minutes from end to end. Nothing here holds hours as a fraction.
const latin = (text: string) => {
  let out = ""
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code >= 0x660 && code <= 0x669) out += code - 0x660
    else if (code >= 0x6f0 && code <= 0x6f9) out += code - 0x6f0
    else out += char
  }
  return out
}

/**
 * "7.5", "7:30" or "٧٫٥" as minutes. Empty is 0. Null when it is not a time of one day,
 * or could be read two ways: "730", "7.30" (18 minutes or 30?) and "1,250".
 */
export function parseTime(text: string): number | null {
  const typed = latin(text.trim())
  if (!typed) return 0
  if (typed.length > 6) return null
  const match = /^(\d{1,2})(?:([:.,٫])(\d{1,2}))?$/.exec(typed)
  if (!match) return null
  const [, whole, mark, part] = match
  let minutes = Number(whole) * 60
  if (mark === ":") {
    if (part.length !== 2 || Number(part) > 59) return null
    minutes += Number(part)
  } else if (mark) {
    // One digit is tenths of an hour; two are taken only as quarters.
    if (part.length === 1) minutes += Number(part) * 6
    else if (["00", "25", "50", "75"].includes(part)) minutes += (Number(part) * 60) / 100
    else return null
  }
  return minutes <= DAY ? minutes : null
}

export const digits = (text: string | number, lang: string) =>
  lang === "ar" ? String(text).replace(/\d/g, (d) => String.fromCharCode(0x660 + Number(d))) : String(text)

export const formatTime = (minutes: number, lang: string) =>
  digits(`${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`, lang)

/** The seven days from `weekStart`, moved in UTC so no clock change can skip one. */
export function weekDays(weekStart: string, offset = 0) {
  const start = Date.parse(`${weekStart}T00:00:00Z`)
  if (Number.isNaN(start)) return []
  return Array.from({ length: 7 }, (_, i) => new Date(start + (i + offset * 7) * 86_400_000).toISOString().slice(0, 10))
}

export function formatDay(day: string, lang: string, options: Intl.DateTimeFormatOptions) {
  const at = new Date(`${day}T00:00:00Z`)
  if (Number.isNaN(at.getTime())) return day
  const locale = lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en-GB"
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(at)
}
