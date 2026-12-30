export type AudioTrack = {
  id: string
  title: string
  src: string
  /** Tracks that share a show are listed under its name. */
  show?: string
  /** Seconds, shown until the file says its own length. */
  duration?: number
  /** Cover picture for the lock screen. */
  artwork?: string
  transcript?: AudioCue[]
}

export type AudioCue = { start: number; end?: number; speaker?: string; text: string }

export type Saved = {
  /** Track id to [seconds reached, finished as 1], least recently heard first. */
  at: Map<string, [number, 0 | 1]>
  rate: number
  volume: number
  last?: string
}

export const RATES = [0.75, 1, 1.25, 1.5, 2]
const KEEP = 200

/** Device storage can hold anything: take only what has the right shape. */
export function readSaved(raw: string | null): Saved {
  const saved: Saved = { at: new Map(), rate: 1, volume: 1 }
  try {
    const data = JSON.parse(raw ?? "")
    if (data?.v !== 1) return saved
    if (RATES.includes(data.rate)) saved.rate = data.rate
    if (data.volume >= 0 && data.volume <= 1) saved.volume = data.volume
    if (typeof data.last === "string") saved.last = data.last
    // Pairs, not an object: an object would sort ids made of digits ahead of the rest.
    for (const [id, seconds, finished] of data.at) {
      if (typeof id === "string" && Number.isFinite(seconds) && seconds >= 0) {
        saved.at.set(id, [seconds, finished ? 1 : 0])
      }
    }
  } catch {
    // Nothing stored, or not ours.
  }
  return saved
}

export function writeSaved(saved: Saved) {
  const at = [...saved.at].slice(-KEEP).map(([id, entry]) => [id, ...entry])
  return JSON.stringify({ v: 1, ...saved, at })
}

/** Where to start again: a little before the place, or the top if it was as good as over. */
export function resumeAt(entry: [number, 0 | 1] | undefined, duration: number) {
  if (!entry || entry[1]) return 0
  const [seconds] = entry
  if (seconds < 3 || (duration > 0 && seconds > duration - 3)) return 0
  return Math.max(0, seconds - 2)
}

/** The line being spoken, or -1. Cues are in order of `start`. */
export function cueAt(cues: AudioCue[], time: number) {
  let low = 0
  let high = cues.length - 1
  let found = -1
  while (low <= high) {
    const middle = (low + high) >> 1
    if (cues[middle].start <= time + 0.05) {
      found = middle
      low = middle + 1
    } else high = middle - 1
  }
  const end = cues[found]?.end
  return end !== undefined && time >= end ? -1 : found
}

export function clock(seconds: number) {
  const all = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const hours = Math.floor(all / 3600)
  const pad = (n: number) => String(n).padStart(2, "0")
  const minutes = Math.floor(all / 60) % 60
  return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(all % 60)}`
}
