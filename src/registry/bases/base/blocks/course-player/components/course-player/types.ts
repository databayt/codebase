export type Attachment = { name: string; href: string }

export type CaptionTrack = { src: string; lang: string; label: string; default?: boolean }

type LessonBase = {
  id: string
  title: string
  /** Seconds, for the outline. */
  duration?: number
  /** Why it is closed. The lesson cannot be opened while this is set. */
  locked?: string
  attachments?: Attachment[]
}

export type VideoLesson = LessonBase & { type: "video"; src: string; poster?: string; captions?: CaptionTrack[] }
export type TextLesson = LessonBase & { type: "text"; body: string[] }
export type FileLesson = LessonBase & { type: "file"; file: Attachment }
export type Lesson = VideoLesson | TextLesson | FileLesson

export type Course = { id: string; title: string; sections: { id: string; title: string; lessons: Lesson[] }[] }

/** Stretches of the video really played, in seconds. */
export type Ranges = [number, number][]

export type LessonProgress = { done?: boolean; position?: number; watched?: Ranges }
export type CourseProgress = Record<string, LessonProgress>

export type CourseNote = { id: string; lessonId: string; at: number | null; text: string }

export type Answer = { ok: true } | { ok: false; error?: string }
export type SaveProgressRequest = {
  courseId: string
  lessonId: string
  position: number
  duration: number
  watched: Ranges
  /** The page may be closing: send with `keepalive` or `sendBeacon`. */
  leaving: boolean
}
export type CompleteRequest = { courseId: string; lessonId: string; by: "watched" | "button" }
export type AddNoteRequest = { courseId: string; lessonId: string; at: number | null; text: string; idempotencyKey: string }
export type AddNoteResult = { ok: true; id: string } | { ok: false; error?: string }
