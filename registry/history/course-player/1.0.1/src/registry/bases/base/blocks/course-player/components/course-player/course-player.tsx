"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { Check, ChevronLeft, ChevronRight, FileText, Lock, PlayCircle } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { COURSE_PLAYER_DICTIONARY, fill, type CoursePlayerLang, type CourseStrings } from "./dictionary"
import { LessonVideo } from "./lesson-video"
import { clock, firstLesson, lessonsOf, safeHref } from "./logic"
import { Notes, useNotes } from "./notes"
import type {
  AddNoteRequest,
  AddNoteResult,
  Answer,
  Attachment,
  CompleteRequest,
  Course,
  CourseNote,
  CourseProgress,
  Lesson,
  SaveProgressRequest,
} from "./types"
import { useProgress } from "./use-progress"

export type CoursePlayerProps = {
  course: Course
  progress?: CourseProgress
  notes?: CourseNote[]
  /** Pass it to control which lesson is open. */
  lessonId?: string
  onLessonChange?: (lessonId: string) => void
  onSaveProgress: (request: SaveProgressRequest) => Promise<Answer>
  onComplete: (request: CompleteRequest) => Promise<Answer>
  onAddNote?: (request: AddNoteRequest) => Promise<AddNoteResult>
  onDeleteNote?: (request: { courseId: string; id: string }) => Promise<Answer>
  /** Share of the video that must be played for it to count. */
  completeAt?: number
  /** Seconds between saves while playing. */
  saveEvery?: number
  /** Anything to show under a lesson, such as its test. */
  renderAfter?: (lesson: Lesson) => React.ReactNode
  /** Defaults to the `[lang]` route param, then English. */
  lang?: CoursePlayerLang
  strings?: Partial<CourseStrings>
  className?: string
}

const NO_PROGRESS: CourseProgress = {}
const NO_NOTES: CourseNote[] = []

export function CoursePlayer(props: CoursePlayerProps) {
  return <Player key={props.course.id} {...props} />
}

function FileLink({ file, label, t }: { file: Attachment; label: string; t: CourseStrings }) {
  const href = safeHref(file.href)
  if (!href) return <span className="text-muted-foreground text-sm">{fill(t.badLink, { name: file.name })}</span>
  return (
    <a
      href={href}
      download={file.name}
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-auto max-w-full py-2 text-start whitespace-normal")}
    >
      <FileText className="size-4" />
      <span className="min-w-0 break-words">{label}</span>
    </a>
  )
}

function Player({
  course,
  progress = NO_PROGRESS,
  notes = NO_NOTES,
  lessonId,
  onLessonChange,
  onSaveProgress,
  onComplete,
  onAddNote,
  onDeleteNote,
  completeAt = 0.9,
  saveEvery = 10,
  renderAfter,
  lang,
  strings,
  className,
}: CoursePlayerProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...COURSE_PLAYER_DICTIONARY[locale], ...strings }
  const lessons = lessonsOf(course)
  const [own, setOwn] = React.useState(() => firstLesson(course, progress))
  const wanted = lessonId ?? own
  const lesson = lessons.find((l) => l.id === wanted) ?? lessons[0]
  const index = lesson ? lessons.indexOf(lesson) : -1

  const track = useProgress({ courseId: course.id, progress, onSaveProgress, onComplete })
  const store = useNotes({ courseId: course.id, notes, onAddNote, onDeleteNote, failedText: t.noteFailed })
  const video = React.useRef<HTMLVideoElement>(null)
  const heading = React.useRef<HTMLDivElement>(null)
  const moved = React.useRef(false)

  React.useEffect(() => {
    if (!moved.current) return
    moved.current = false
    heading.current?.focus()
  }, [lesson?.id])

  function open(id: string) {
    if (id === lesson?.id) return heading.current?.focus()
    moved.current = true
    setOwn(id)
    onLessonChange?.(id)
  }

  const dir = locale === "ar" ? "rtl" : "ltr"
  if (!lesson) {
    return (
      <div dir={dir} lang={locale} className={cn("text-muted-foreground py-10 text-center text-sm", className)}>
        {t.empty}
      </div>
    )
  }

  const mine = track.view(lesson.id)
  const completion = track.completion[lesson.id]
  const done = lessons.filter((l) => track.view(l.id).done).length
  const files = lesson.attachments ?? []

  return (
    <section
      data-slot="course-player"
      aria-label={t.course}
      dir={dir}
      lang={locale}
      className={cn("mx-auto grid w-full max-w-6xl gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]", className)}
    >
      <div className="bg-card text-card-foreground min-w-0 space-y-4 rounded-xl border p-4 sm:p-6">
        <div
          ref={heading}
          role="heading"
          aria-level={2}
          tabIndex={-1}
          dir="auto"
          className="focus-visible:ring-ring rounded-sm text-start text-lg font-semibold break-words outline-none focus-visible:ring-2"
        >
          {lesson.title}
        </div>

        {lesson.locked ? (
          <div data-slot="course-locked" role="status" className="bg-muted flex items-start gap-3 rounded-lg p-4 text-sm">
            <Lock className="mt-0.5 size-4 shrink-0" />
            <div>
              <div className="font-semibold">{t.lockedTitle}</div>
              <div dir="auto" className="text-muted-foreground">{lesson.locked}</div>
            </div>
          </div>
        ) : (
          <React.Fragment key={lesson.id}>
            {lesson.type === "video" ? (
              <LessonVideo
                lesson={lesson}
                position={mine.position}
                watched={mine.watched}
                done={mine.done}
                unsaved={track.unsaved.has(lesson.id)}
                completeAt={completeAt}
                saveEvery={saveEvery}
                video={video}
                onSave={track.save}
                onWatched={(id) => void track.complete(id, "watched")}
                t={t}
              />
            ) : lesson.type === "text" ? (
              <div dir="auto" className="space-y-3 text-start leading-relaxed">
                {lesson.body.map((text, i) => (
                  <p key={i} dir="auto" className="m-0 break-words">
                    {text}
                  </p>
                ))}
              </div>
            ) : (
              <FileLink file={lesson.file} label={fill(t.download, { name: lesson.file.name })} t={t} />
            )}

            {track.unsaved.has(lesson.id) ? (
              <div role="status" className="text-destructive text-sm">{t.unsaved}</div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              {mine.done ? (
                <div role="status" className="flex items-center gap-2 text-sm font-medium">
                  <Check className="size-4" />
                  {t.completed}
                </div>
              ) : (
                <Button
                  disabled={completion?.busy}
                  onClick={() => {
                    heading.current?.focus()
                    void track.complete(lesson.id, "button")
                  }}
                >
                  {completion?.busy ? t.completing : t.markDone}
                </Button>
              )}
              {!mine.done && completion?.failed ? (
                <div role="alert" className="text-destructive flex flex-wrap items-center gap-2 text-sm">
                  {completion.error ?? t.completeFailed}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      heading.current?.focus()
                      void track.complete(lesson.id, completion.by)
                    }}
                  >
                    {t.retry}
                  </Button>
                </div>
              ) : null}
            </div>

            {files.length ? (
              <div className="space-y-2">
                <div className="font-semibold">{t.attachments}</div>
                <div className="flex flex-wrap gap-2">
                  {files.map((file) => (
                    <FileLink key={`${file.name}:${file.href}`} file={file} label={file.name} t={t} />
                  ))}
                </div>
              </div>
            ) : null}

            {onAddNote ? (
              <Notes
                lessonId={lesson.id}
                store={store}
                canDelete={!!onDeleteNote}
                now={() => (lesson.type === "video" && video.current ? Math.floor(video.current.currentTime) : null)}
                onJump={(seconds) => {
                  if (!video.current) return
                  video.current.currentTime = seconds
                  video.current.focus()
                }}
                t={t}
              />
            ) : null}
            {renderAfter?.(lesson)}
          </React.Fragment>
        )}

        <div className="flex justify-between gap-2 border-t pt-4">
          <Button variant="outline" disabled={index <= 0} onClick={() => open(lessons[index - 1].id)}>
            <ChevronLeft className="size-4 rtl:rotate-180" />
            {t.previous}
          </Button>
          <Button variant="outline" disabled={index >= lessons.length - 1} onClick={() => open(lessons[index + 1].id)}>
            {t.next}
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Button>
        </div>
      </div>

      <nav aria-label={t.outline} className="bg-card text-card-foreground space-y-4 self-start rounded-xl border p-4">
        <div className="space-y-2">
          <div dir="auto" className="text-start font-semibold">{course.title}</div>
          <div
            role="progressbar"
            aria-label={t.outline}
            aria-valuemin={0}
            aria-valuemax={lessons.length}
            aria-valuenow={done}
            className="bg-muted h-2 overflow-hidden rounded-full"
          >
            <div className="bg-primary h-full" style={{ width: `${(done / lessons.length) * 100}%` }} />
          </div>
          <div data-slot="course-count" className="text-muted-foreground text-xs">
            {fill(t.progress, { done: String(done), total: String(lessons.length) })}
          </div>
        </div>
        {course.sections.map((section) => (
          <div key={section.id} className="space-y-1">
            <div dir="auto" className="text-muted-foreground text-start text-sm font-medium">{section.title}</div>
            <ul className="m-0 list-none p-0">
              {section.lessons.map((item) => {
                const finished = track.view(item.id).done
                const Icon = item.locked ? Lock : finished ? Check : item.type === "video" ? PlayCircle : FileText
                return (
                  <li key={item.id} className="m-0">
                    <button
                      type="button"
                      data-lesson={item.id}
                      aria-current={item.id === lesson.id ? "true" : undefined}
                      onClick={() => open(item.id)}
                      className={cn(
                        "hover:bg-muted focus-visible:ring-ring flex min-h-11 w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm outline-none focus-visible:ring-2",
                        item.id === lesson.id && "bg-muted font-semibold",
                        item.locked && "text-muted-foreground"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span dir="auto" className="min-w-0 flex-1 text-start break-words">{item.title}</span>
                      {item.locked || finished ? <span className="sr-only">{item.locked ? t.locked : t.done}</span> : null}
                      {item.duration ? (
                        <span dir="ltr" className="text-muted-foreground text-xs tabular-nums">{clock(item.duration)}</span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    </section>
  )
}
