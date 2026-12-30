import type { EventInfo } from "./types"

/** Backslash first, or the ones added for the others would be escaped again. */
export const escapeText = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n")
    // Other control characters are not allowed in a calendar file.
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")

const bytes = (char: string) => {
  const code = char.codePointAt(0)!
  return code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
}

/**
 * Lines of at most 75 octets, never cutting a character in two. The blank that
 * starts a continuation line is one of its 75.
 */
export function fold(line: string) {
  const lines: string[] = []
  let part = ""
  let size = 0
  for (const char of line) {
    if (size + bytes(char) > 75) {
      lines.push(part)
      part = " "
      size = 1
    }
    part += char
    size += bytes(char)
  }
  lines.push(part)
  return lines.join("\r\n")
}

const stamp = (instant: number) =>
  new Date(instant).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")

/** An .ics file for one event. Ticket codes stay out: calendars get shared. */
export function eventCalendar(event: EventInfo, uid: string, now: number) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Event Tickets//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${escapeText(uid)}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(Date.parse(event.startsAt))}`,
    `DTEND:${stamp(Date.parse(event.endsAt))}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText([event.venue, event.address].filter(Boolean).join(", "))}`,
    ...(event.summary ? [`DESCRIPTION:${escapeText(event.summary)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ]
  return lines.map(fold).join("\r\n") + "\r\n"
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
