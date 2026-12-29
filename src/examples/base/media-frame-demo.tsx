"use client"

import { useParams } from "next/navigation"

import { MediaFrame } from "@/components/atom/media-frame"

const photo = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#99f6e4"/><circle cx="560" cy="200" r="80" fill="#fef9c3"/><path d="M0 420 260 250 520 430 800 330V600H0Z" fill="#0f766e"/></svg>`
)}`

export default function MediaFrameDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"

  return (
    <div className="grid w-full max-w-lg gap-4 sm:grid-cols-2">
      <MediaFrame src={photo} alt={ar ? "تلال خضراء" : "Green hills"} />
      <MediaFrame label={ar ? "الصورة قريباً" : "Photo coming soon"} />
    </div>
  )
}
