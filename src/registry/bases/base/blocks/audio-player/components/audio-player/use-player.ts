"use client"

import * as React from "react"

import { readSaved, resumeAt, writeSaved, type AudioTrack, type Saved } from "./logic"

const CHANGED = "audio-player-saved"
const SAVE_EVERY = 5000

function subscribe(changed: () => void) {
  window.addEventListener(CHANGED, changed)
  window.addEventListener("storage", changed)
  return () => {
    window.removeEventListener(CHANGED, changed)
    window.removeEventListener("storage", changed)
  }
}

function readRaw(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/** When storage is off or full, settings still work until the page closes. */
const memory = new Map<string, string>()
const current = (key: string) => memory.get(key) ?? readRaw(key)

function update(key: string, change: (saved: Saved) => void) {
  const saved = readSaved(current(key))
  change(saved)
  const next = writeSaved(saved)
  try {
    window.localStorage.setItem(key, next)
    memory.delete(key)
  } catch {
    memory.set(key, next)
  }
  window.dispatchEvent(new Event(CHANGED))
}

const never = () => () => {}

/** One audio element, the track it holds, and what the device remembers about it. */
export function usePlayer(tracks: AudioTrack[], storageKey: string) {
  const audio = React.useRef<HTMLAudioElement>(null)
  const hydrated = React.useSyncExternalStore(never, () => true, () => false)
  const raw = React.useSyncExternalStore(subscribe, () => current(storageKey), () => null)
  const saved = React.useMemo(() => readSaved(raw), [raw])

  const [chosen, setChosen] = React.useState<string | null>(null)
  const [queued, setQueued] = React.useState<string[]>([])
  const [state, setState] = React.useState({
    playing: false,
    waiting: false,
    failed: false,
    time: 0,
    duration: 0,
  })

  const byId = new Map(tracks.map((t) => [t.id, t]))
  // Picked once the device can be read, so a later write cannot move it.
  if (hydrated && tracks.length && (chosen === null || !byId.has(chosen))) {
    setChosen(saved.last && byId.has(saved.last) ? saved.last : tracks[0].id)
  }
  const track = chosen === null ? undefined : byId.get(chosen)
  const queue = queued.filter((id) => byId.has(id))

  const box = React.useRef({
    id: "",
    src: "",
    /** Goes up on every load, so an answer about an older one is ignored. */
    turn: 0,
    /** False until the saved place is restored, so a fresh 0 never overwrites it. */
    ready: false,
    startAt: null as number | null,
    time: 0,
    /** Kept here, because the element is gone when the player leaves the page. */
    ended: false,
    savedAt: 0,
  })

  function keep() {
    const now = box.current
    if (!now.ready || !now.id) return
    now.savedAt = Date.now()
    const finished = now.ended
    const seconds = finished ? 0 : now.time
    update(storageKey, (s) => {
      // Re-inserted, so the cap drops the least recently heard.
      s.at.delete(now.id)
      s.at.set(now.id, [Math.floor(seconds * 10) / 10, finished ? 1 : 0])
      s.last = now.id
    })
  }

  function start() {
    const el = audio.current
    if (!el) return
    const turn = box.current.turn
    el.play()?.catch((error: Error) => {
      // A new source cut this call short, or the browser wants a tap first.
      if (turn !== box.current.turn || error.name === "AbortError") return
      setState((s) => ({ ...s, playing: false, waiting: false }))
    })
  }

  function load(next: AudioTrack, play: boolean, at?: number) {
    const now = box.current
    const el = audio.current
    if (!el) return
    if (now.id && now.id !== next.id) keep()
    now.turn++
    now.id = next.id
    now.src = next.src
    now.ready = false
    now.startAt = at ?? null
    now.time = at ?? 0
    now.ended = false
    setState({ playing: false, waiting: play && !!next.src, failed: false, time: at ?? 0, duration: next.duration ?? 0 })
    if (!next.src) return el.removeAttribute("src")
    el.src = next.src
    el.defaultPlaybackRate = el.playbackRate = saved.rate
    el.volume = saved.volume
    el.load()
    if (play) start()
  }

  // A track the app removed or re-addressed. One that is playing is left alone:
  // signed addresses change on every refresh.
  React.useEffect(() => {
    const now = box.current
    const el = audio.current
    if (!track || !el) return
    const timer = window.setTimeout(() => {
      if (now.id !== track.id) load(track, false)
      else if (now.src !== track.src && (el.paused || state.failed)) {
        load(track, false, now.ready || now.time ? now.time : undefined)
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [track?.id, track?.src, state.failed]) // eslint-disable-line react-hooks/exhaustive-deps

  const leave = React.useRef(keep)
  React.useEffect(() => {
    leave.current = keep
  })

  React.useEffect(() => {
    const el = audio.current
    const save = () => leave.current()
    // One sound at a time, whoever else on the page starts.
    const other = (event: Event) => {
      const source = event.target as HTMLMediaElement
      if (!el) return
      if (source === el) document.querySelectorAll("audio").forEach((x) => x !== el && !x.muted && x.pause())
      else if (!source.muted) el.pause()
    }
    const hidden = () => document.visibilityState === "hidden" && save()
    document.addEventListener("play", other, true)
    document.addEventListener("visibilitychange", hidden)
    window.addEventListener("pagehide", save)
    return () => {
      document.removeEventListener("play", other, true)
      document.removeEventListener("visibilitychange", hidden)
      window.removeEventListener("pagehide", save)
      save()
      el?.pause()
    }
  }, [])

  function jump(seconds: number) {
    const el = audio.current
    const now = box.current
    if (!el || !track) return
    const end = Number.isFinite(el.duration) ? el.duration : state.duration || Infinity
    const to = Math.max(0, Math.min(seconds, end))
    now.time = to
    if (el.readyState === 0) now.startAt = to
    else el.currentTime = to
    setState((s) => ({ ...s, time: to }))
  }

  function select(id: string) {
    const next = byId.get(id)
    if (!next) return
    if (id === box.current.id && !state.failed) return start()
    setChosen(id)
    setQueued((q) => q.filter((x) => x !== id))
    load(next, true)
  }

  const index = tracks.findIndex((t) => t.id === track?.id)
  const after = tracks[index + 1]
  const nextId = queue[0] ?? (after && after.show === track?.show ? after.id : undefined)
  const previousId = tracks[index - 1]?.id

  const events = {
    onLoadedMetadata() {
      const el = audio.current!
      const now = box.current
      const length = Number.isFinite(el.duration) ? el.duration : 0
      const at = now.startAt ?? resumeAt(saved.at.get(now.id), length)
      now.startAt = null
      if (at > 0) el.currentTime = at
      now.time = at
      now.ready = true
      setState((s) => ({ ...s, time: at, duration: length || s.duration }))
    },
    onDurationChange() {
      const length = audio.current!.duration
      if (Number.isFinite(length)) setState((s) => ({ ...s, duration: length }))
    },
    onTimeUpdate() {
      const el = audio.current!
      const now = box.current
      if (!now.ready) return
      now.time = el.currentTime
      now.ended = el.ended
      setState((s) => ({ ...s, time: el.currentTime }))
      if (Date.now() - now.savedAt > SAVE_EVERY) keep()
    },
    onPlay: () => setState((s) => ({ ...s, playing: true })),
    onPlaying: () => setState((s) => ({ ...s, playing: true, waiting: false })),
    onWaiting: () => setState((s) => ({ ...s, waiting: true })),
    onCanPlay: () => setState((s) => ({ ...s, waiting: false })),
    onPause() {
      // The end pauses first, and must not be stored as a place.
      box.current.ended = audio.current!.ended
      setState((s) => ({ ...s, playing: false, waiting: false }))
      keep()
    },
    onEnded() {
      box.current.ended = true
      keep()
      setState((s) => ({ ...s, playing: false, waiting: false }))
      if (nextId) select(nextId)
    },
    onError() {
      if (!audio.current!.getAttribute("src")) return
      box.current.ready = false
      setState((s) => ({ ...s, playing: false, waiting: false, failed: true }))
    },
  }

  return {
    audio,
    events,
    track,
    saved,
    queue,
    nextId,
    previousId,
    ...state,
    select,
    jump,
    skip: (by: number) => jump((audio.current?.readyState ? audio.current.currentTime : box.current.time) + by),
    toggle() {
      const el = audio.current
      if (!el || !track) return
      if (el.paused) start()
      else el.pause()
    },
    pause: () => audio.current?.pause(),
    play: start,
    retry() {
      // Keeps the place it broke at.
      if (track) load(track, true, box.current.time || undefined)
    },
    setRate(rate: number) {
      const el = audio.current
      if (el) el.defaultPlaybackRate = el.playbackRate = rate
      update(storageKey, (s) => void (s.rate = rate))
    },
    setVolume(volume: number) {
      if (audio.current) audio.current.volume = volume
      update(storageKey, (s) => void (s.volume = volume))
    },
    enqueue: (id: string) => setQueued((q) => (q.includes(id) ? q : [...q, id])),
    dequeue: (id: string) => setQueued((q) => q.filter((x) => x !== id)),
  }
}

/** Lock screen and media keys, where the browser has them. */
export function useMediaSession(player: Omit<ReturnType<typeof usePlayer>, "audio" | "events">) {
  const latest = React.useRef(player)
  React.useEffect(() => {
    latest.current = player
  })
  const { track, playing, duration, time } = player
  // Claimed by playing, so a silent player never takes the keys from another.
  const owns = React.useRef(false)

  React.useEffect(() => {
    if (playing) owns.current = true
    if (!owns.current || !track || !("mediaSession" in navigator)) return
    const session = navigator.mediaSession
    const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => latest.current.play()],
      ["pause", () => latest.current.pause()],
      ["seekbackward", (d) => latest.current.skip(-(d.seekOffset ?? 15))],
      ["seekforward", (d) => latest.current.skip(d.seekOffset ?? 30)],
      ["seekto", (d) => d.seekTime !== undefined && latest.current.jump(d.seekTime)],
      ["previoustrack", () => latest.current.previousId && latest.current.select(latest.current.previousId)],
      ["nexttrack", () => latest.current.nextId && latest.current.select(latest.current.nextId)],
    ]
    try {
      session.metadata = new MediaMetadata({
        title: track.title,
        artist: track.show ?? "",
        artwork: track.artwork ? [{ src: track.artwork }] : [],
      })
      session.playbackState = playing ? "playing" : "paused"
    } catch {
      // An older browser: no lock screen card.
    }
    for (const [action, handler] of actions) {
      try {
        session.setActionHandler(action, handler)
      } catch {
        // This action is not offered here.
      }
    }
  }, [track?.id, track?.title, track?.show, track?.artwork, playing]) // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (!owns.current || !("mediaSession" in navigator) || !(duration > 0)) return
    try {
      navigator.mediaSession.setPositionState?.({
        duration,
        position: Math.min(time, duration),
        playbackRate: player.saved.rate,
      })
    } catch {
      // Refused values: the lock screen keeps its last position.
    }
  }, [duration, time, player.saved.rate])

  React.useEffect(
    () => () => {
      if (!owns.current || !("mediaSession" in navigator)) return
      navigator.mediaSession.metadata = null
      for (const action of ["play", "pause", "seekbackward", "seekforward", "seekto", "previoustrack", "nexttrack"] as const) {
        try {
          navigator.mediaSession.setActionHandler(action, null)
        } catch {
          // Never set here.
        }
      }
    },
    []
  )
}
