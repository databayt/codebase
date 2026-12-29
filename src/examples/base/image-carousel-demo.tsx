"use client"

import { useParams } from "next/navigation"

import { ImageCarousel } from "@/components/atom/image-carousel"

const photo = (hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="hsl(${hue} 60% 75%)"/><path d="M0 430 200 260 380 420 560 300 800 470V600H0Z" fill="hsl(${hue} 45% 40%)"/></svg>`
  )}`

export default function ImageCarouselDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const images = [200, 160, 40, 20, 340, 280, 240].map((hue, i) => ({
    src: photo(hue),
    alt: ar ? `صورة ${i + 1}` : `Photo ${i + 1}`,
  }))

  return (
    <ImageCarousel
      images={images}
      prevLabel={ar ? "الصورة السابقة" : undefined}
      nextLabel={ar ? "الصورة التالية" : undefined}
      className="max-w-sm"
    />
  )
}
