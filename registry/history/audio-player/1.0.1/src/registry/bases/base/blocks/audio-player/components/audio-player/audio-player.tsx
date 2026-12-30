"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import {
  ListPlus,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { AUDIO_PLAYER_DICTIONARY, fill, type AudioPlayerLang, type AudioPlayerStrings } from "./dictionary"
import { clock, RATES, type AudioTrack } from "./logic"
import { Transcript } from "./transcript"
import { useMediaSession, usePlayer } from "./use-player"

export type AudioPlayerProps = {
  tracks: AudioTrack[]
  /** Where this device keeps places, speed and volume. */
  storageKey?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: AudioPlayerLang
  strings?: Partial<AudioPlayerStrings>
  className?: string
}

export function AudioPlayer({ tracks, storageKey = "audio-player", lang, strings, className }: AudioPlayerProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...AUDIO_PLAYER_DICTIONARY[locale], ...strings }
  const { audio, events, ...player } = usePlayer(tracks, storageKey)
  useMediaSession(player)

  const { track, time, duration, playing, saved, queue } = player
  const muted = saved.volume === 0
  const before = React.useRef(1)
  const list = React.useRef<HTMLDivElement>(null)
  const main = React.useRef<HTMLButtonElement>(null)
  // Next at the last track and Retry once it works both go away under the finger:
  // the focus moves to Play instead of the top of the page.
  const held = React.useRef<HTMLElement | null>(null)
  const gone = (el: HTMLElement) => !el.isConnected || el.matches(":disabled")
  React.useLayoutEffect(() => {
    if (!held.current || !gone(held.current)) return
    const from = held.current
    held.current = null
    const now = document.activeElement
    if (now && now !== document.body && now !== from) return
    if (main.current && !gone(main.current)) main.current.focus({ preventScroll: true })
    else list.current?.focus({ preventScroll: true })
  })

  const shows = new Map<string, AudioTrack[]>()
  for (const item of tracks) {
    const name = item.show ?? ""
    shows.set(name, [...(shows.get(name) ?? []), item])
  }

  const press = (id: string) => (id === track?.id && playing ? player.pause() : player.select(id))

  return (
    <section
      data-slot="audio-player"
      aria-label={t.player}
      dir={locale === "ar" ? "rtl" : "ltr"}
      lang={locale}
      onFocus={(e) => (held.current = e.target)}
      onBlur={(e) => {
        if (!gone(e.target)) held.current = null
      }}
      className={cn("bg-card text-card-foreground mx-auto w-full max-w-2xl space-y-5 rounded-xl border p-4 sm:p-6", className)}
    >
      <audio ref={audio} preload="metadata" {...events} />

      {!track ? (
        <div className="text-muted-foreground py-8 text-center text-sm">{tracks.length ? t.loading : t.empty}</div>
      ) : (
        <div data-slot="audio-now" className="space-y-3">
          <div className="min-w-0">
            {track.show ? <div className="text-muted-foreground truncate text-sm">{track.show}</div> : null}
            <div dir="auto" data-slot="audio-title" className="text-start text-lg font-semibold break-words">
              {track.title}
            </div>
          </div>

          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.round(duration))}
              step={1}
              value={Math.min(Math.floor(time), Math.round(duration) || 0)}
              disabled={!duration || !track.src}
              aria-label={t.position}
              aria-valuetext={fill(t.positionText, { time: clock(time), total: clock(duration) })}
              onChange={(e) => player.jump(Number(e.target.value))}
              className="accent-primary h-6 w-full cursor-pointer disabled:cursor-default"
            />
            <div className="text-muted-foreground flex justify-between text-xs tabular-nums">
              <span dir="ltr" data-slot="audio-time">{clock(time)}</span>
              <span dir="ltr">{duration ? clock(duration) : "–:––"}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={t.previous}
              disabled={!player.previousId}
              onClick={() => player.select(player.previousId!)}
            >
              <SkipBack className="size-5 rtl:rotate-180" />
            </Button>
            <Button variant="ghost" className="h-11 gap-1 px-2" aria-label={t.back} onClick={() => player.skip(-15)}>
              <RotateCcw className="size-5" />
              <span className="text-xs tabular-nums">15</span>
            </Button>
            <Button
              ref={main}
              size="icon"
              className="size-14 rounded-full"
              aria-label={playing ? t.pause : t.play}
              disabled={!track.src}
              onClick={player.toggle}
            >
              {player.waiting ? (
                <LoaderCircle className="size-6 motion-safe:animate-spin" />
              ) : playing ? (
                <Pause className="size-6" />
              ) : (
                <Play className="size-6" />
              )}
            </Button>
            <Button variant="ghost" className="h-11 gap-1 px-2" aria-label={t.forward} onClick={() => player.skip(30)}>
              <span className="text-xs tabular-nums">30</span>
              <RotateCw className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={t.next}
              disabled={!player.nextId}
              onClick={() => player.select(player.nextId!)}
            >
              <SkipForward className="size-5 rtl:rotate-180" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <label className="flex items-center gap-2">
              <span className="text-muted-foreground">{t.speed}</span>
              <select
                value={saved.rate}
                onChange={(e) => player.setRate(Number(e.target.value))}
                className="border-input bg-background focus-visible:ring-ring h-9 rounded-md border px-2 outline-none focus-visible:ring-2"
              >
                {RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}×
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label={muted ? t.unmute : t.mute}
                onClick={() => {
                  if (!muted) before.current = saved.volume
                  player.setVolume(muted ? before.current : 0)
                }}
              >
                {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </Button>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(saved.volume * 100)}
                aria-label={t.volume}
                onChange={(e) => player.setVolume(Number(e.target.value) / 100)}
                className="accent-primary h-6 w-28 cursor-pointer"
              />
            </div>
          </div>

          {!track.src ? <div className="text-muted-foreground text-sm">{t.noAudio}</div> : null}
          <div role="status" className="sr-only">
            {player.waiting ? t.loading : ""}
          </div>
          {player.failed ? (
            <div role="alert" className="border-destructive/50 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <span className="text-destructive">{t.failed}</span>
              <Button size="sm" variant="outline" onClick={player.retry}>
                {t.retry}
              </Button>
            </div>
          ) : null}
        </div>
      )}

      {track?.transcript?.length ? (
        <div className="space-y-2">
          <div className="text-sm font-semibold">{t.transcript}</div>
          <Transcript
            key={track.id}
            cues={track.transcript}
            time={time}
            label={t.transcript}
            onJump={(seconds) => {
              player.jump(seconds)
              player.play()
            }}
          />
        </div>
      ) : null}

      <div ref={list} data-slot="audio-tracks" tabIndex={-1} aria-label={t.tracks} role="group" className="space-y-4 outline-none">
        {[...shows].map(([name, items]) => (
          <div key={name} className="space-y-1">
            <div className="text-sm font-semibold">{name || t.tracks}</div>
            <ul className="m-0 list-none divide-y p-0">
              {items.map((item) => {
                const kept = saved.at.get(item.id)
                const current = item.id === track?.id
                const waiting = queue.includes(item.id)
                return (
                  <li key={item.id} data-track={item.id} className="m-0 flex items-center gap-2 py-2">
                    <Button
                      variant={current ? "secondary" : "ghost"}
                      size="icon"
                      className="size-10 shrink-0"
                      aria-label={current && playing ? `${t.pause}: ${item.title}` : fill(t.playTrack, { title: item.title })}
                      onClick={() => press(item.id)}
                    >
                      {current && playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                    </Button>
                    <div className="min-w-0 flex-1" aria-current={current ? "true" : undefined}>
                      <div dir="auto" className={cn("truncate text-start text-sm", current && "font-semibold")}>
                        {item.title}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {kept?.[1] ? t.played : kept?.[0] ? fill(t.inProgress, { time: clock(kept[0]) }) : item.duration ? <span dir="ltr">{clock(item.duration)}</span> : null}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-10 shrink-0"
                      aria-pressed={waiting}
                      aria-label={fill(waiting ? t.removeFromQueue : t.addToQueue, { title: item.title })}
                      disabled={current}
                      onClick={() => (waiting ? player.dequeue(item.id) : player.enqueue(item.id))}
                    >
                      {waiting ? <X className="size-4" /> : <ListPlus className="size-4" />}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      {queue.length ? (
        <div data-slot="audio-queue" className="space-y-1">
          <div className="text-sm font-semibold">{t.queue}</div>
          <ol className="m-0 list-none p-0">
            {queue.map((id) => {
              const item = tracks.find((x) => x.id === id)!
              return (
                <li key={id} className="m-0 flex items-center justify-between gap-2 text-sm">
                  <span dir="auto" className="min-w-0 truncate">{item.title}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={fill(t.removeFromQueue, { title: item.title })}
                    onClick={() => {
                      player.dequeue(id)
                      list.current?.focus()
                    }}
                  >
                    <X className="size-4" />
                  </Button>
                </li>
              )
            })}
          </ol>
        </div>
      ) : null}
    </section>
  )
}
