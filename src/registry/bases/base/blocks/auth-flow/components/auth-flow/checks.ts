export const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{${key}}`).join(String(value)), text)

// randomUUID is missing on plain http, such as a laptop on a local network.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("")
}

/** ASCII digits from whatever was typed or pasted, Arabic and Persian digits included. */
export function readCode(raw: string, length: number) {
  let code = ""
  for (let i = 0; i < raw.length && code.length < length; i++) {
    const at = raw.charCodeAt(i)
    if (at >= 0x30 && at <= 0x39) code += raw[i]
    else if (at >= 0x0660 && at <= 0x0669) code += String(at - 0x0660)
    else if (at >= 0x06f0 && at <= 0x06f9) code += String(at - 0x06f0)
  }
  return code
}

/** A loose shape check. Only your server can tell whether the address is real. */
export function looksLikeEmail(value: string) {
  const at = value.indexOf("@")
  const dot = value.lastIndexOf(".")
  return (
    value.length <= 254 &&
    at > 0 &&
    at === value.lastIndexOf("@") &&
    dot > at + 1 &&
    dot < value.length - 1 &&
    !/\s/.test(value)
  )
}
