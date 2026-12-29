"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { BlurImage } from "@/components/atom/blur-image"
import { Button } from "@/components/ui/button"

const photo = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#fcd34d"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs><rect width="960" height="640" fill="url(#s)"/><circle cx="680" cy="230" r="70" fill="#fff7ed"/><path d="M0 460 220 270 420 450 620 320 960 520V640H0Z" fill="#7c2d12"/><path d="M0 560 300 430 620 580 960 480V640H0Z" fill="#431407"/></svg>`
)}`

export default function BlurImageDemo() {
  const ar = useParams<{ lang: string }>().lang === "ar"
  const [run, setRun] = React.useState(0)

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-xl bg-muted">
        <BlurImage key={run} src={photo} alt={ar ? "جبال عند الغروب" : "Mountains at sunset"} fill className="object-cover" />
      </div>
      <Button variant="outline" size="sm" onClick={() => setRun(run + 1)}>
        {ar ? "إعادة" : "Replay"}
      </Button>
    </div>
  )
}
