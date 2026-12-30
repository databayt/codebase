"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowDown, ArrowUp, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { TASK_DICTIONARY, type TaskLang, type TaskStrings } from "./dictionary"
import { selectClass, TaskSheet } from "./task-sheet"
import {
  filterTasks,
  formatDay,
  groupTasks,
  isOverdue,
  sortTasks,
  STATUSES,
  todayIn,
  type Filters,
  type Grouping,
  type Person,
  type Sort,
  type Task,
  type TaskStatus,
} from "./tasks"
import {
  useTasks,
  type CreateRequest,
  type CreateResult,
  type UpdateRequest,
  type UpdateResult,
} from "./use-tasks"

export type TaskListProps = {
  tasks: Task[]
  people: Person[]
  /** IANA name. Decides which day is today. */
  timeZone: string
  onCreate: (request: CreateRequest) => Promise<CreateResult>
  onUpdate: (request: UpdateRequest) => Promise<UpdateResult>
  /** Defaults to the `[lang]` route param, then English. */
  lang?: TaskLang
  strings?: Partial<TaskStrings>
  className?: string
}

const never = () => () => {}

export function TaskList({ tasks, people, timeZone, onCreate, onUpdate, lang, strings, className }: TaskListProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...TASK_DICTIONARY[locale], ...strings }
  // Empty while rendering on the server, where "today" may be another day.
  const today = React.useSyncExternalStore(never, () => todayIn(timeZone), () => "")
  const store = useTasks(tasks, onUpdate, onCreate)

  const [title, setTitle] = React.useState("")
  const [filters, setFilters] = React.useState<Filters>({ status: "", assignee: "", overdue: false })
  const [grouping, setGrouping] = React.useState<Grouping>("status")
  const [sort, setSort] = React.useState<Sort>("due")
  const [open, setOpen] = React.useState<Task | null>(null)
  const [failures, setFailures] = React.useState<{ id: string; text: string }[]>([])
  const [notice, setNotice] = React.useState("")
  const root = React.useRef<HTMLDivElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const list = React.useRef<HTMLUListElement>(null)
  // A row that changes group is moved in the page, which drops its focus.
  const refocus = React.useRef("")
  const filtersNow = React.useRef(filters)

  React.useEffect(() => {
    filtersNow.current = filters
    const want = refocus.current
    if (!want) return
    refocus.current = ""
    if (document.activeElement !== document.body) return
    const target = root.current?.querySelector<HTMLElement>(want)
    // Not onto a neighbour: a second key press would change that task.
    ;(target ?? list.current)?.focus()
  })

  const names = new Map(people.map((person) => [person.id, person.name]))
  const shown = sortTasks(filterTasks(store.list, filters, today), sort, locale)
  const groups = groupTasks(shown, grouping, today)
  const openNow = open && store.list.find((task) => task.id === open.id)

  async function add() {
    const name = title.trim()
    if (!name) return
    setTitle("")
    setNotice("")
    const fields = {
      title: name,
      description: "",
      status: "todo" as const,
      priority: "normal" as const,
      assigneeId: names.has(filters.assignee) ? filters.assignee : "",
      due: "",
    }
    if (await store.add(fields)) announceAdded(fields)
  }

  function announceAdded(fields: Omit<Task, "id">) {
    const visible = filterTasks([{ ...fields, id: "" }], filtersNow.current, today).length
    setNotice(visible ? t.added : t.addedHidden)
  }

  async function setStatus(task: Task, status: TaskStatus, from: string) {
    if (task.status === status) return
    refocus.current = `[data-${from}="${CSS.escape(task.id)}"]`
    setFailures((all) => all.filter((f) => f.id !== task.id))
    const result = await store.update(task.id, { status })
    if (result.ok) return
    const why = t.updateFailed.replace("{title}", task.title)
    setFailures((all) => [...all.filter((f) => f.id !== task.id), { id: task.id, text: result.error ? `${why} ${result.error}` : why }])
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const target = event.target as HTMLElement
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const id = target.dataset.title
    if (id === undefined && target !== list.current) return
    if (event.code === "KeyN") {
      event.preventDefault()
      return input.current?.focus()
    }
    const titles = [...(list.current?.querySelectorAll<HTMLElement>("[data-title]") ?? [])]
    const at = titles.indexOf(target)
    const moves: Record<string, number> = { ArrowDown: at + 1, ArrowUp: Math.max(at - 1, 0), Home: 0, End: titles.length - 1 }
    const to = moves[event.key]
    if (to !== undefined) {
      event.preventDefault()
      return titles[Math.min(to, titles.length - 1)]?.focus()
    }
    const digit = ["Digit1", "Digit2", "Digit3"].indexOf(event.code)
    const task = store.list.find((item) => item.id === id)
    if (digit < 0 || !task || event.repeat) return
    event.preventDefault()
    void setStatus(task, STATUSES[digit], "title")
  }

  const patch = (next: Partial<Filters>) => setFilters((now) => ({ ...now, ...next }))
  const label = "flex items-center gap-1 text-xs text-muted-foreground"

  return (
    <div
      ref={root}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="task-list"
      className={cn("flex w-full flex-col gap-3 p-4 text-start text-foreground", className)}
    >
      <div className="text-lg font-semibold">{t.title}</div>
      <Input
        ref={input}
        className="h-11"
        value={title}
        maxLength={200}
        enterKeyHint="done"
        aria-label={t.quickAddLabel}
        placeholder={t.quickAdd}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          // Enter also ends input-method composition; that one is not ours.
          if (event.key !== "Enter" || event.repeat || event.nativeEvent.isComposing || event.keyCode === 229) return
          event.preventDefault()
          void add()
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <select aria-label={t.status} name="filterStatus" className={selectClass} value={filters.status} onChange={(e) => patch({ status: STATUSES.find((s) => s === e.target.value) ?? "" })}>
          <option value="">{t.anyStatus}</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {t[status]}
            </option>
          ))}
        </select>
        <select aria-label={t.assignee} name="filterAssignee" className={selectClass} value={filters.assignee} onChange={(e) => patch({ assignee: e.target.value })}>
          <option value="">{t.anyone}</option>
          <option value="-">{t.nobody}</option>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
        <Button type="button" variant={filters.overdue ? "default" : "outline"} className="h-10" aria-pressed={filters.overdue} onClick={() => patch({ overdue: !filters.overdue })}>
          {t.onlyOverdue}
        </Button>
        <label className={cn(label, "ms-auto")}>
          {t.groupBy}
          <select name="grouping" className={cn(selectClass, "text-foreground")} value={grouping} onChange={(e) => setGrouping(e.target.value === "due" ? "due" : "status")}>
            <option value="status">{t.byStatus}</option>
            <option value="due">{t.byDue}</option>
          </select>
        </label>
        <label className={label}>
          {t.sortBy}
          <select name="sort" className={cn(selectClass, "text-foreground")} value={sort} onChange={(e) => setSort((["due", "priority", "title"] as const).find((s) => s === e.target.value) ?? "due")}>
            <option value="due">{t.sortDue}</option>
            <option value="priority">{t.sortPriority}</option>
            <option value="title">{t.sortTitle}</option>
          </select>
        </label>
      </div>

      <span role="status" data-slot="task-notice" className="text-sm text-muted-foreground empty:hidden">
        {notice}
      </span>

      {store.adding.map(({ request, failed, error }) => (
        <div key={request.idempotencyKey} data-slot="task-adding" className={cn("flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-2 text-sm", failed && "border-destructive/50")}>
          <span className="min-w-0 flex-1 break-words">{request.title}</span>
          {failed ? (
            <>
              <span role="alert" className="text-destructive">
                {error ?? t.addFailed}
              </span>
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={async () => {
                  input.current?.focus()
                  if (await store.retry(request)) announceAdded(request)
                }}
              >
                {t.retry}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-10"
                onClick={() => {
                  input.current?.focus()
                  store.discard(request.idempotencyKey)
                }}
              >
                {t.discard}
              </Button>
            </>
          ) : (
            <span role="status" className="flex items-center gap-1 text-muted-foreground">
              <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
              {t.adding}
            </span>
          )}
        </div>
      ))}

      {failures.map((failure) => (
        <div key={failure.id} role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-sm text-destructive">
          <span className="min-w-0 flex-1 break-words">{failure.text}</span>
          <Button
            type="button"
            variant="ghost"
            className="h-10"
            onClick={() => {
              input.current?.focus()
              setFailures((all) => all.filter((f) => f.id !== failure.id))
            }}
          >
            {t.dismiss}
          </Button>
        </div>
      ))}

      {groups.length === 0 && (
        <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
          {store.list.length ? t.noMatch : t.empty}
        </div>
      )}
      {/* One flat list: a task that changes group keeps its row. */}
      <ul ref={list} tabIndex={-1} onKeyDown={onKeyDown} className={cn("m-0 list-none overflow-hidden rounded-lg border p-0 outline-none", !groups.length && "hidden")}>
        {groups.flatMap((group) => [
          <li key={`group-${group.id}`} data-slot="task-group" className="m-0 border-b bg-muted px-3 py-1.5 text-xs font-semibold">
            {t[group.id]} · {group.tasks.length}
          </li>,
          ...group.tasks.map((task) => {
            const late = isOverdue(task, today)
            const name = names.get(task.assigneeId)
            return (
              <li key={task.id} data-slot="task-row" className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-card px-3 py-1 last:border-b-0">
                <button
                  type="button"
                  data-title={task.id}
                  aria-label={t.open.replace("{title}", task.title)}
                  onClick={() => setOpen(task)}
                  className={cn(
                    "min-h-10 min-w-0 flex-1 basis-48 rounded-sm text-start text-sm font-medium break-words outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50",
                    task.status === "done" && "text-muted-foreground line-through"
                  )}
                >
                  {task.title}
                </button>
                {store.saving(task.id) && <Loader2 role="img" aria-label={t.saving} className="size-4 text-muted-foreground motion-safe:animate-spin" />}
                <span className={cn("flex items-center gap-0.5 text-xs", task.priority === "high" ? "font-semibold" : "text-muted-foreground")}>
                  {task.priority === "high" && <ArrowUp className="size-3" aria-hidden />}
                  {task.priority === "low" && <ArrowDown className="size-3" aria-hidden />}
                  {t[task.priority]}
                </span>
                <span className="max-w-32 truncate text-xs text-muted-foreground">{name ?? t.nobody}</span>
                <span className={cn("text-xs", late ? "font-semibold text-destructive" : "text-muted-foreground")}>
                  {task.due && <bdi>{formatDay(task.due, locale)}</bdi>}
                  {late && ` · ${t.overdue}`}
                </span>
                <select
                  data-status={task.id}
                  aria-label={t.statusOf.replace("{title}", task.title)}
                  className={cn(selectClass, "ms-auto")}
                  value={task.status}
                  onChange={(event) => {
                    const status = STATUSES.find((s) => s === event.target.value)
                    if (status) void setStatus(task, status, "status")
                  }}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t[status]}
                    </option>
                  ))}
                </select>
              </li>
            )
          }),
        ])}
      </ul>
      <div className="text-xs text-muted-foreground max-md:hidden">{t.keys}</div>

      {open && (
        <TaskSheet
          key={open.id}
          task={openNow ?? open}
          gone={!openNow}
          people={people}
          lang={locale}
          t={t}
          onSave={(changes) => store.update(open.id, changes)}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
