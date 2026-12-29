// Plain module (no "use client"): server components compute a `blurDataURL`
// here, and calling a function exported from a client module would throw.

/** Neutral 16×10 placeholder for images with no stored blur; reads in light and dark. */
export const NEUTRAL_BLUR =
  "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoQAAwAA4BaJaQAA3AA/vEAgAA="

/** A solid-colour placeholder from a hex the data already carries. */
export function blurFromColor(color: string | null | undefined) {
  const hex = color?.trim()
  if (!hex || !/^#[0-9a-fA-F]{3,8}$/.test(hex)) return undefined
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3Crect width='1' height='1' fill='%23${hex.slice(1)}'/%3E%3C/svg%3E`
}
