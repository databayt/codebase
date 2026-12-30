"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import {
  ResourceTable,
  type ResourceColumn,
  type ResourceQuery,
  type ResourceTarget,
} from "@/registry/bases/base/blocks/resource-table/components/resource-table"

const TEXT = {
  en: {
    label: "Workshop tools",
    name: "Tool",
    kind: "Kind",
    state: "Condition",
    count: "In stock",
    shelf: "Shelf",
    kinds: { hand: "Hand tool", power: "Power tool", measure: "Measuring" },
    states: { ready: "Ready", repair: "Needs repair", retired: "Retired" },
    names: ["Plane", "Chisel", "Drill", "Sander", "Square", "Calliper", "Saw", "Clamp"],
    check: "Mark ready",
    retire: "Retire",
    remove: "Remove",
    broken: "This one is out with the repairer. (Demo: every seventh tool fails.)",
  },
  ar: {
    label: "عُدّة الورشة",
    name: "الأداة",
    kind: "النوع",
    state: "الحالة",
    count: "المتوفر",
    shelf: "الرف",
    kinds: { hand: "يدوية", power: "كهربائية", measure: "للقياس" },
    states: { ready: "جاهزة", repair: "تحتاج إصلاحًا", retired: "خارج الخدمة" },
    names: ["مسحاج", "إزميل", "مثقاب", "صنفرة", "زاوية", "قدمة", "منشار", "ملزمة"],
    check: "تعليمها جاهزة",
    retire: "إخراجها من الخدمة",
    remove: "حذف",
    broken: "هذه عند المصلّح الآن. (تجربة: كل أداة سابعة تفشل.)",
  },
}

type Kind = "hand" | "power" | "measure"
type State = "ready" | "repair" | "retired"
type Tool = { id: string; index: number; kind: Kind; state: State; count: number }

const START: Tool[] = Array.from({ length: 34 }, (_, i) => ({
  id: `tool-${i + 1}`,
  index: i,
  kind: (["hand", "power", "measure"] as const)[i % 3],
  state: i % 5 === 2 ? "repair" : "ready",
  count: ((i * 7) % 12) + 1,
}))

const pause = () => new Promise((resolve) => setTimeout(resolve, 400))

export default function ResourceTableDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  // Stands in for your database.
  const tools = React.useRef(START)
  const nameOf = (tool: Tool) => `${t.names[tool.index % t.names.length]} ${tool.index + 1}`

  function matching(search: string, filters: Record<string, string>) {
    const needle = search.toLowerCase()
    return tools.current.filter(
      (tool) =>
        nameOf(tool).toLowerCase().includes(needle) &&
        (!filters.kind || tool.kind === filters.kind) &&
        (!filters.state || tool.state === filters.state)
    )
  }

  async function load({ search, filters, sort, page, pageSize }: ResourceQuery) {
    await pause()
    const found = matching(search, filters)
    if (sort) {
      const turn = sort.direction === "desc" ? -1 : 1
      found.sort(
        (a, b) =>
          turn * (sort.id === "count" ? a.count - b.count : nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }))
      )
    }
    return {
      ok: true as const,
      rows: found.slice((page - 1) * pageSize, page * pageSize),
      total: found.length,
    }
  }

  const set = (ids: string[], state: State) => {
    tools.current = tools.current.map((tool) => (ids.includes(tool.id) ? { ...tool, state } : tool))
  }

  async function mark(target: ResourceTarget, state: State) {
    await pause()
    const ids =
      target.type === "ids"
        ? target.ids
        : matching(target.search, target.filters)
            .map((tool) => tool.id)
            .filter((id) => !target.except.includes(id))
    const failed = ids.filter((id) => Number(id.slice(5)) % 7 === 0)
    set(ids.filter((id) => !failed.includes(id)), state)
    return { ok: true as const, failed: failed.map((id) => ({ id, error: t.broken })) }
  }

  const columns: ResourceColumn<Tool>[] = [
    { id: "name", header: t.name, cell: nameOf, sortable: true, fixed: true, phone: true },
    {
      id: "kind",
      header: t.kind,
      cell: (tool) => t.kinds[tool.kind],
      filter: Object.entries(t.kinds).map(([value, label]) => ({ value, label })),
    },
    {
      id: "state",
      header: t.state,
      cell: (tool) => t.states[tool.state],
      filter: Object.entries(t.states).map(([value, label]) => ({ value, label })),
      phone: true,
    },
    { id: "count", header: t.count, cell: (tool) => tool.count, sortable: true, phone: true },
    { id: "shelf", header: t.shelf, cell: (tool) => (tool.index % 6) + 1 },
  ]

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <ResourceTable
        label={t.label}
        columns={columns}
        load={load}
        getRowId={(tool) => tool.id}
        getRowLabel={nameOf}
        pageSize={8}
        pageSizes={[8, 16, 32]}
        selectAll
        bulkActions={[
          { id: "ready", label: t.check, run: (target) => mark(target, "ready") },
          { id: "retired", label: t.retire, destructive: true, run: (target) => mark(target, "retired") },
        ]}
        rowActions={[
          {
            id: "remove",
            label: t.remove,
            destructive: true,
            confirm: true,
            run: async (tool) => {
              await pause()
              tools.current = tools.current.filter((other) => other.id !== tool.id)
              return { ok: true }
            },
          },
        ]}
      />
    </div>
  )
}
