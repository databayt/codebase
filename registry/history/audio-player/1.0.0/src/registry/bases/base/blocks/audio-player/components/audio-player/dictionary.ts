export type AudioPlayerLang = "en" | "ar"

const en = {
  player: "Audio player",
  play: "Play",
  pause: "Pause",
  back: "Back 15 seconds",
  forward: "Forward 30 seconds",
  previous: "Previous track",
  next: "Next track",
  position: "Position",
  positionText: "{time} of {total}",
  speed: "Speed",
  volume: "Volume",
  mute: "Mute",
  unmute: "Unmute",
  loading: "Loading audio…",
  failed: "This audio could not be played.",
  retry: "Try again",
  noAudio: "No audio file for this one yet.",
  tracks: "Tracks",
  playTrack: "Play {title}",
  addToQueue: "Add {title} to the queue",
  removeFromQueue: "Remove {title} from the queue",
  queue: "Up next",
  queueEmpty: "Nothing queued.",
  played: "Played",
  inProgress: "Stopped at {time}",
  transcript: "Transcript",
  empty: "There is nothing to listen to yet.",
}

export type AudioPlayerStrings = typeof en

const ar: AudioPlayerStrings = {
  player: "مشغّل الصوت",
  play: "تشغيل",
  pause: "إيقاف مؤقت",
  back: "ارجع ١٥ ثانية",
  forward: "تقدّم ٣٠ ثانية",
  previous: "المقطع السابق",
  next: "المقطع التالي",
  position: "موضع الاستماع",
  positionText: "{time} من {total}",
  speed: "السرعة",
  volume: "مستوى الصوت",
  mute: "كتم الصوت",
  unmute: "إلغاء الكتم",
  loading: "يجري تحميل الصوت…",
  failed: "تعذّر تشغيل هذا المقطع.",
  retry: "أعد المحاولة",
  noAudio: "لا يوجد ملف صوتي لهذا المقطع بعد.",
  tracks: "المقاطع",
  playTrack: "شغّل «{title}»",
  addToQueue: "أضف «{title}» إلى قائمة الانتظار",
  removeFromQueue: "أزل «{title}» من قائمة الانتظار",
  queue: "التالي في الدور",
  queueEmpty: "قائمة الانتظار فارغة.",
  played: "استمعت إليه",
  inProgress: "توقفت عند {time}",
  transcript: "النص المكتوب",
  empty: "لا يوجد ما تستمع إليه بعد.",
}

export const AUDIO_PLAYER_DICTIONARY: Record<AudioPlayerLang, AudioPlayerStrings> = { en, ar }

export const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all)
