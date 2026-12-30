"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { cn } from "@/lib/utils"

import { assignmentDictionary, type AssignmentLang, type AssignmentStrings } from "./dictionary"
import { formatInstant, formatNumber, isPast } from "./logic"
import type { MarkingOptions } from "./marking"
import { Student } from "./student"
import { Teacher } from "./teacher"
import type { WorkOptions } from "./work"

type Common = { lang?: AssignmentLang; strings?: Partial<AssignmentStrings>; className?: string }
export type StudentProps = Common & WorkOptions & { role: "student" }
export type TeacherProps = Common & MarkingOptions & { role: "teacher" }
export type AssignmentsProps = StudentProps | TeacherProps

/** One assignment, seen by the person doing it or the person marking it. */
export function Assignments(props: AssignmentsProps) {
  const { task, className } = props
  const params = useParams<{ lang?: string }>()
  const lang: AssignmentLang = props.lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...assignmentDictionary[lang], ...props.strings }
  const id = React.useId()
  const past = isPast(props.now, task.dueAt)

  return (
    <section dir={lang === "ar" ? "rtl" : "ltr"} data-slot="assignments" aria-labelledby={id} className={cn("flex w-full flex-col gap-3 text-start", className)}>
      <header className="flex flex-col gap-1">
        <div id={id} className="text-lg font-semibold">
          <bdi>{task.title}</bdi>
        </div>
        <div data-slot="assignments-due" className="flex flex-wrap gap-x-2 text-sm">
          <span>{t.due.replace("{when}", formatInstant(task.dueAt, lang, props.timeZone))}</span>
          {past && <strong className="text-destructive">{t.pastDue}</strong>}
        </div>
        <div className="text-xs text-muted-foreground">
          {`${task.allowLate ? t.lateTaken : t.lateRefused} ${t.worth.replace("{max}", formatNumber(task.maxScore, lang))}`}
        </div>
        <div dir="auto" className="text-sm whitespace-pre-wrap">{task.instructions}</div>
      </header>
      {props.role === "student" ? (
        <Student key={task.id} {...props} lang={lang} t={t} />
      ) : (
        <Teacher key={task.id} {...props} lang={lang} t={t} />
      )}
    </section>
  )
}
