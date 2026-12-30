export const STATUSES = ["todo", "doing", "done"] as const
export const PRIORITIES = ["high", "normal", "low"] as const
export type TaskStatus = (typeof STATUSES)[number]
export type TaskPriority = (typeof PRIORITIES)[number]

export type Task = {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  /** Empty when nobody has it. */
  assigneeId: string
  /** A plain day, YYYY-MM-DD, or empty. */
  due: string
}
export type TaskFields = Omit<Task, "id">
export const FIELDS = ["title", "description", "status", "priority", "assigneeId", "due"] as const
export type Person = { id: string; name: string }

export type Sort = "due" | "priority" | "title"
export type Grouping = "status" | "due"
export type Filters = {
  status: "" | TaskStatus
  /** "" for anyone, "-" for nobody, else a person's id. */
  assignee: string
  overdue: boolean
}
export type GroupId = TaskStatus | "overdue" | "today" | "upcoming" | "undated"

export const isOverdue = (task: Task, today: string) =>
  !!today && !!task.due && task.due < today && task.status !== "done"

export function filterTasks(tasks: Task[], filters: Filters, today: string) {
  return tasks.filter(
    (task) =>
      (!filters.status || task.status === filters.status) &&
      (!filters.assignee || (filters.assignee === "-" ? !task.assigneeId : task.assigneeId === filters.assignee)) &&
      (!filters.overdue || isOverdue(task, today))
  )
}

export function sortTasks(tasks: Task[], sort: Sort, lang: string) {
  const byTitle = (a: Task, b: Task) => a.title.localeCompare(b.title, lang)
  // Tasks without a day go last.
  const byDue = (a: Task, b: Task) => (a.due || "9999").localeCompare(b.due || "9999")
  const byPriority = (a: Task, b: Task) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority)
  const order = { due: [byDue, byPriority, byTitle], priority: [byPriority, byDue, byTitle], title: [byTitle, byDue] }[sort]
  return [...tasks].sort((a, b) => {
    for (const compare of order) {
      const result = compare(a, b)
      if (result) return result
    }
    return 0
  })
}

function dueGroup(task: Task, today: string): GroupId {
  if (task.status === "done") return "done"
  if (!task.due) return "undated"
  if (isOverdue(task, today)) return "overdue"
  return task.due === today ? "today" : "upcoming"
}

/** The groups that have tasks, in the order they are read. */
export function groupTasks(tasks: Task[], by: Grouping, today: string) {
  const ids: GroupId[] = by === "status" ? ["doing", "todo", "done"] : ["overdue", "today", "upcoming", "undated", "done"]
  return ids
    .map((id) => ({
      id,
      tasks: tasks.filter((task) => (by === "status" ? task.status : dueGroup(task, today)) === id),
    }))
    .filter((group) => group.tasks.length)
}

/** Today's date where `timeZone` is. */
export function todayIn(timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now)
  const part = (type: string) => parts.find((p) => p.type === type)?.value
  return `${part("year")}-${part("month")}-${part("day")}`
}

export function formatDay(day: string, lang: string) {
  const date = new Date(`${day}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return day
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-u-nu-latn" : "en", { day: "numeric", month: "short", timeZone: "UTC" }).format(date)
}

// randomUUID is missing on plain http.
export function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
