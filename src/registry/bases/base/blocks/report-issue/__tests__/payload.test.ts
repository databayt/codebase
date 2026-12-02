import { describe, expect, it } from "vitest"

import {
  buildReportPayload,
  buildServiceBody,
  collectContext,
  countMeaningfulTokens,
  floorFor,
  meetsFloor,
  sanitizePageUrl,
} from "../lib/report-client/payload"

const win = (over: Record<string, unknown> = {}) => ({
  location: {
    href: "https://school.example/ar/students?token=SECRET#x",
    pathname: "/ar/students",
  },
  innerWidth: 390.4,
  innerHeight: 844,
  navigator: { userAgent: "UA/1", language: "ar-SD" },
  document: { documentElement: { dir: "", lang: "" } },
  ...over,
})

describe("sanitizePageUrl", () => {
  it("drops query and fragment", () => {
    expect(sanitizePageUrl("https://a.com/new-password?token=abc#frag")).toBe(
      "https://a.com/new-password"
    )
  })
  it("survives a relative url", () => {
    expect(sanitizePageUrl("/x?y=1")).toBe("/x")
    expect(sanitizePageUrl("")).toBe("")
  })
})

describe("floors", () => {
  it("anonymous 30/5, signed-in 10/3, low floor 10/3", () => {
    expect(floorFor({})).toEqual({ minChars: 30, minTokens: 5 })
    expect(floorFor({ signedIn: true })).toEqual({ minChars: 10, minTokens: 3 })
    expect(floorFor({ lowFloor: true })).toEqual({ minChars: 10, minTokens: 3 })
  })
  it("keyboard mash does not meet the floor", () => {
    expect(countMeaningfulTokens("asdf asdf asdf asdf asdf asdf")).toBe(1)
    expect(meetsFloor("asdf asdf asdf asdf asdf asdf", floorFor({}))).toBe(false)
  })
  it("a real Arabic sentence does", () => {
    expect(meetsFloor("لا أستطيع فتح صفحة الدرجات منذ الصباح", floorFor({}))).toBe(true)
  })
})

describe("collectContext", () => {
  it("builds viewport, route, sanitized url and rtl from the language", () => {
    const c = collectContext(win(), "ar")
    expect(c).toMatchObject({
      pageUrl: "https://school.example/ar/students",
      route: "/ar/students",
      viewport: "390x844",
      dir: "rtl",
      locale: "ar",
      userAgent: "UA/1",
    })
  })
  it("prefers the document dir", () => {
    const c = collectContext(win({ document: { documentElement: { dir: "ltr", lang: "en" } } }))
    expect(c.dir).toBe("ltr")
    expect(c.locale).toBe("en")
  })
})

describe("buildReportPayload", () => {
  const context = collectContext(win(), "en")
  it("omits empty optionals and trims", () => {
    const p = buildReportPayload({
      description: "  The save button does nothing  ",
      steps: "   ",
      context,
      consoleErrors: [],
    })
    expect(p.description).toBe("The save button does nothing")
    expect(p.steps).toBeUndefined()
    expect(p.consoleErrors).toBeUndefined()
    expect(p.category).toBe("other")
  })
  it("carries versions and attachment keys", () => {
    const p = buildReportPayload({
      description: "x".repeat(40),
      context,
      appVersion: "1.2.3",
      lockVersion: "1.0.4",
      screenshotKey: "uploads/a/20261202/x.jpg",
    })
    expect(p).toMatchObject({ appVersion: "1.2.3", lockVersion: "1.0.4", screenshotKey: "uploads/a/20261202/x.jpg" })
  })
})

describe("buildServiceBody", () => {
  it("attaches the server-resolved reporter and tenant", () => {
    const body = buildServiceBody(
      { description: "The timetable shows the wrong day", category: "data" },
      { id: "u1", email: "a@b.c", role: "TEACHER", tenantId: "school-7" }
    )
    expect(body).toMatchObject({
      description: "The timetable shows the wrong day",
      category: "data",
      reporter: { id: "u1", email: "a@b.c", role: "TEACHER" },
      tenantId: "school-7",
    })
    expect(body).not.toHaveProperty("steps")
  })
  it("ignores an identity the browser claims", () => {
    const body = buildServiceBody(
      {
        description: "I am pretending to be somebody else",
        reporter: { id: "admin", role: "DEVELOPER" },
        tenantId: "other",
      },
      null
    )
    expect(body).not.toHaveProperty("reporter")
    expect(body).not.toHaveProperty("tenantId")
  })
  it("rejects a too-short description", () => {
    expect(buildServiceBody({ description: "short" }, null)).toBeNull()
    expect(buildServiceBody("nope", null)).toBeNull()
  })
  it("caps console errors at the newest 10 x 300 and drops malformed optionals", () => {
    const errors = Array.from({ length: 15 }, (_, i) => `e${i}`.padEnd(400, "x"))
    const body = buildServiceBody(
      { description: "something is broken here", consoleErrors: errors, viewport: "wide", dir: "up" },
      null
    ) as { consoleErrors: string[] }
    expect(body.consoleErrors).toHaveLength(10)
    expect(body.consoleErrors[0]!.startsWith("e5")).toBe(true)
    expect(body.consoleErrors.every((e) => e.length === 300)).toBe(true)
    expect(body).not.toHaveProperty("viewport")
    expect(body).not.toHaveProperty("dir")
  })
})
