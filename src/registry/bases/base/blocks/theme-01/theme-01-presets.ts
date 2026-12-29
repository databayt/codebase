export type Theme01Mode = "light" | "dark"

type Seed = {
  hue: number
  /** Chroma of the primary colour. */
  chroma: number
  /** Primary lightness in light and dark mode. */
  light: number
  dark: number
  radius: string
}

/** Builds the token set the preview overrides, for one mode. */
function tokens(seed: Seed, mode: Theme01Mode): Record<string, string> {
  const { hue, chroma, radius } = seed
  const dark = mode === "dark"
  const tint = Math.min(chroma, 0.04)
  const c = (l: number, amount = tint) => `oklch(${l} ${amount} ${hue})`

  const background = c(dark ? 0.17 : 0.99, tint / 4)
  const foreground = c(dark ? 0.96 : 0.2, tint / 2)
  const card = c(dark ? 0.22 : 1, dark ? tint / 3 : 0)
  const soft = c(dark ? 0.28 : 0.95, tint / 2)
  const border = c(dark ? 0.34 : 0.9, tint / 2)
  const primary = c(dark ? seed.dark : seed.light, chroma)

  return {
    "--background": background,
    "--foreground": foreground,
    "--card": card,
    "--card-foreground": foreground,
    "--primary": primary,
    "--primary-foreground": c((dark ? seed.dark : seed.light) > 0.65 ? 0.18 : 0.99, tint / 4),
    "--secondary": soft,
    "--secondary-foreground": foreground,
    "--muted": soft,
    "--muted-foreground": c(dark ? 0.73 : 0.48, tint / 2),
    "--accent": c(dark ? 0.32 : 0.93, tint),
    "--accent-foreground": foreground,
    "--border": border,
    "--input": border,
    "--ring": primary,
    "--radius": radius,
  }
}

const seeds = {
  lagoon: { hue: 220, chroma: 0.13, light: 0.52, dark: 0.76, radius: "0.625rem" },
  moss: { hue: 145, chroma: 0.11, light: 0.48, dark: 0.78, radius: "0.5rem" },
  kiln: { hue: 42, chroma: 0.16, light: 0.55, dark: 0.74, radius: "0.375rem" },
  mulberry: { hue: 330, chroma: 0.15, light: 0.47, dark: 0.76, radius: "0.875rem" },
  flint: { hue: 260, chroma: 0.02, light: 0.3, dark: 0.9, radius: "0.25rem" },
  wheat: { hue: 85, chroma: 0.12, light: 0.78, dark: 0.82, radius: "0.625rem" },
  poppy: { hue: 18, chroma: 0.19, light: 0.53, dark: 0.72, radius: "1.25rem" },
  frost: { hue: 285, chroma: 0.14, light: 0.5, dark: 0.77, radius: "0rem" },
} satisfies Record<string, Seed>

export type Theme01PresetId = keyof typeof seeds

export const theme01Presets = (Object.keys(seeds) as Theme01PresetId[]).map(
  (id) => ({
    id,
    light: tokens(seeds[id], "light"),
    dark: tokens(seeds[id], "dark"),
  })
)
