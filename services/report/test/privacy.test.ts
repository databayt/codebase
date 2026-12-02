import { describe, expect, it } from "vitest"
import { buildBody, buildTitle } from "../src/content"

// Support issues can land in a public repo; a scrub cannot catch a child's name.
const words = "ابني أحمد محمد ما قادر يدخل الحصه"

describe("support issues never quote the reporter", () => {
  it("title is topic + route only", () => {
    const t = buildTitle({ kind: "support", category: "auth", topic: "login", description: words, route: "/ar/live" })
    expect(t).toBe("[login] support case on /ar/live")
    expect(t).not.toContain("أحمد")
  })

  it("body holds the ref, not the words", () => {
    const body = buildBody({
      kind: "support", topic: "login", app: "hogwarts", tenantSlug: "alabidae", ref: "R-test",
      createdAt: "2026-12-02T00:00:00Z", bucket: "needs-human",
      reporter: { isTeam: false }, result: {}, triage: {},
      input: { description: words, category: "auth", consoleErrors: [], steps: words, actual: words },
    } as any)
    expect(body).not.toContain("أحمد")
    expect(body).toContain("R-test")
    expect(body).toContain("<!-- case:alabidae/R-test -->")
  })
})
