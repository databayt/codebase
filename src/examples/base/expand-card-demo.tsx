import { ExpandCard, type ExpandCardItem } from "@/components/atom/expand-card"

// Inline SVG covers keep the demo free of remote image hosts.
const cover = (hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="400" height="240" fill="hsl(${hue} 60% 55%)"/></svg>`
  )}`

const items: ExpandCardItem[] = [
  {
    title: "Getting started",
    description: "Install and configure",
    src: cover(220),
    ctaText: "Read",
    ctaLink: "#",
    content: <p>Install the atom with the CLI, then import it. Cards expand with a shared-layout animation.</p>,
  },
  {
    title: "Theming",
    description: "Semantic tokens",
    src: cover(30),
    ctaText: "Read",
    ctaLink: "#",
    content: <p>Everything uses semantic color tokens, so light and dark themes work out of the box.</p>,
  },
]

export default function ExpandCardDemo() {
  return <ExpandCard items={items} />
}
