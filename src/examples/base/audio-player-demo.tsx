"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { AudioPlayer, type AudioTrack } from "@/registry/bases/base/blocks/audio-player/components/audio-player"

const TEXT = {
  en: {
    garden: "Notes from a window garden",
    night: "The night sky, slowly",
    tracks: ["Choosing a pot that drains", "Watering without guessing", "Finding your first planet"],
    who: ["Host", "Guest"],
    lines: [
      "Welcome. The sound you hear is a test tone made by your browser.",
      "Press any line to jump to it.",
      "The line being played is marked and kept in view.",
      "Stop whenever you like. Your place is kept on this device.",
    ],
  },
  ar: {
    garden: "دفتر حديقة النافذة",
    night: "سماء الليل على مهل",
    tracks: ["أصيص يصرّف الماء", "الريّ من غير تخمين", "كيف تجد كوكبك الأول"],
    who: ["المقدّمة", "الضيف"],
    lines: [
      "أهلًا بكم. ما تسمعونه نغمة تجريبية يولّدها متصفحكم.",
      "اضغطوا على أي سطر للانتقال إليه.",
      "السطر الجاري مميَّز ويبقى ظاهرًا أمامكم.",
      "توقفوا متى شئتم، فموضعكم محفوظ على هذا الجهاز.",
    ],
  },
}

/** A soft tone as a WAV file, so the preview needs no network. */
function tone(seconds: number, pitch: number) {
  const rate = 8000
  const data = new DataView(new ArrayBuffer(44 + seconds * rate))
  const text = (at: number, value: string) => [...value].forEach((c, i) => data.setUint8(at + i, c.charCodeAt(0)))
  text(0, "RIFF")
  data.setUint32(4, 36 + seconds * rate, true)
  text(8, "WAVEfmt ")
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 1, true)
  data.setUint32(24, rate, true)
  data.setUint32(28, rate, true)
  data.setUint16(32, 1, true)
  data.setUint16(34, 8, true)
  text(36, "data")
  data.setUint32(40, seconds * rate, true)
  for (let i = 0; i < seconds * rate; i++) {
    const swell = Math.sin((Math.PI * (i % rate)) / rate)
    data.setUint8(44 + i, 128 + Math.round(14 * swell * Math.sin((2 * Math.PI * pitch * i) / rate)))
  }
  return URL.createObjectURL(new Blob([data.buffer], { type: "audio/wav" }))
}

export default function AudioPlayerDemo() {
  const params = useParams<{ lang?: string }>()
  const lang = params?.lang === "ar" ? "ar" : "en"
  const t = TEXT[lang]
  const [sounds, setSounds] = React.useState<string[]>([])

  React.useEffect(() => {
    let made: string[] = []
    const timer = window.setTimeout(() => {
      made = [tone(90, 220), tone(60, 262), tone(75, 196)]
      setSounds(made)
    }, 0)
    return () => {
      window.clearTimeout(timer)
      made.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  const tracks: AudioTrack[] = t.tracks.map((title, i) => ({
    id: `t${i}`,
    title,
    show: i < 2 ? t.garden : t.night,
    duration: [90, 60, 75][i],
    src: sounds[i] ?? "",
    transcript: i === 0 ? t.lines.map((text, n) => ({ start: n * 20, speaker: t.who[n % 2], text })) : undefined,
  }))

  return <AudioPlayer tracks={tracks} storageKey="audio-player-demo" />
}
