"use client"

import * as React from "react"

const STORE = "order-queue:sound"

function read() {
  try {
    return window.localStorage.getItem(STORE) === "on"
  } catch {
    return false
  }
}

const never = () => () => {}

/**
 * A short rising tone made in the browser. A page may only make noise after a
 * press, so the audio context is built inside one and nowhere else.
 */
export function useSound() {
  const stored = React.useSyncExternalStore(never, read, () => false)
  // The choice made now, which also covers a device that cannot store it.
  const [chosen, setChosen] = React.useState<boolean | null>(null)
  const [running, setRunning] = React.useState(false)
  const audio = React.useRef<AudioContext | null>(null)
  const wanted = chosen ?? stored

  function unlock() {
    try {
      if (!audio.current) {
        audio.current = new window.AudioContext()
        audio.current.onstatechange = () => setRunning(audio.current?.state === "running")
      }
      const context = audio.current
      if (context.state === "running") setRunning(true)
      else void context.resume().then(() => setRunning(context.state === "running"), () => {})
    } catch {
      // No sound on this device: the announcement and the board still work.
    }
  }

  const play = React.useCallback(() => {
    const context = audio.current
    if (!context) return
    try {
      ;[523, 784].forEach((pitch, i) => {
        const tone = context.createOscillator()
        const volume = context.createGain()
        const start = context.currentTime + i * 0.18
        tone.frequency.value = pitch
        volume.gain.setValueAtTime(0.4, start)
        volume.gain.linearRampToValueAtTime(0, start + 0.16)
        tone.connect(volume)
        volume.connect(context.destination)
        tone.start(start)
        tone.stop(start + 0.16)
      })
    } catch {
      // A closed or broken audio device must not stop the board.
    }
  }, [])

  React.useEffect(() => () => void audio.current?.close().catch(() => {}), [])

  return {
    state: !wanted ? ("off" as const) : running ? ("on" as const) : ("waiting" as const),
    play: React.useCallback(() => {
      if (wanted) play()
    }, [wanted, play]),
    /** Call from any press, so a stored choice can start working. */
    wake() {
      if (wanted && !running) unlock()
    },
    toggle() {
      const next = !(wanted && running)
      setChosen(next)
      try {
        window.localStorage.setItem(STORE, next ? "on" : "off")
      } catch {
        // Kept in memory until the page closes.
      }
      if (next) {
        unlock()
        play()
      }
    },
  }
}
