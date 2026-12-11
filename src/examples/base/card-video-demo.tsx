import { CardVideo, type CardVideoItem } from "@/components/atom/card-video"

const cover = (hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="hsl(${hue} 55% 55%)"/></svg>`
  )}`

const items: CardVideoItem[] = [
  { title: "Product tour", description: "A walkthrough of the whole platform in five minutes.", link: "#tour", image: cover(210), date: "Dec 2", author: "Databayt" },
  { title: "Setup guide", description: "Install and configure.", link: "#setup", image: cover(20), date: "Dec 3", author: "Sara" },
  { title: "Theming", description: "Tokens and dark mode.", link: "#theming", image: cover(140), date: "Dec 5", author: "Omar" },
  { title: "Deploying", description: "Ship to production.", link: "#deploy", image: cover(300), date: "Dec 7", author: "Sara" },
]

export default function CardVideoDemo() {
  return <CardVideo items={items} />
}
