import { describe, expect, it, vi } from "vitest"

import {
  checkUpload,
  listMyReports,
  submitReportToService,
  uploadToService,
  type ServiceContext,
} from "../lib/report-client/proxy"
import { createMobileReportRoute, createReportUploadRoute } from "../lib/report-client/routes"
import { uploadReportFile } from "../lib/report-client/upload-client"
import { pickRecorderMime } from "../components/report-issue/voice"

const env = { url: "https://svc.test", appId: "hogwarts", appKey: "sekret" }
const body = { description: "The grades page shows nothing at all", category: "data" }

function ctx(fetchImpl: typeof fetch): ServiceContext {
  return { env, fetch: fetchImpl, clientIp: "203.0.113.9" }
}
const reply = (data: unknown, status = 200) =>
  vi.fn(async () => Response.json(data, { status })) as unknown as typeof fetch & ReturnType<typeof vi.fn>

describe("submitReportToService", () => {
  it("posts json with the app headers and the reporter, and returns filed with a real number", async () => {
    const f = reply({ ref: "R-1", status: "filed", issue: { number: 42, url: "https://github.com/x/y/issues/42" } })
    const res = await submitReportToService(ctx(f), body, { id: "u1", tenantId: "s1" })
    expect(res).toEqual({
      ok: true,
      ref: "R-1",
      status: "filed",
      issue: { number: 42, url: "https://github.com/x/y/issues/42" },
    })
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe("https://svc.test/v1/reports")
    expect(init.method).toBe("POST")
    const h = init.headers as Headers
    expect(h.get("x-app-id")).toBe("hogwarts")
    expect(h.get("x-app-key")).toBe("sekret")
    expect(h.get("content-type")).toBe("application/json")
    expect(h.get("x-forwarded-for")).toBe("203.0.113.9")
    const sent = JSON.parse(init.body as string)
    expect(sent).toMatchObject({ description: body.description, reporter: { id: "u1" }, tenantId: "s1" })
  })

  it("never fakes an issue number: received stays received", async () => {
    const res = await submitReportToService(ctx(reply({ ref: "R-2", status: "received" })), body, null)
    expect(res).toEqual({ ok: true, ref: "R-2", status: "received" })
    // a "filed" answer without a usable issue is shown as received
    const odd = await submitReportToService(ctx(reply({ ref: "R-3", status: "filed", issue: {} })), body, null)
    expect(odd).toMatchObject({ ok: true, status: "received" })
    expect((odd as { issue?: unknown }).issue).toBeUndefined()
  })

  it("does not call the service for a body that cannot pass", async () => {
    const f = reply({})
    expect(await submitReportToService(ctx(f), { description: "no" }, null)).toEqual({ ok: false, error: "invalid" })
    expect(f).not.toHaveBeenCalled()
  })

  it("maps failures: 422 invalid, 401/403 config, 5xx and network unavailable", async () => {
    expect(await submitReportToService(ctx(reply({}, 422)), body, null)).toEqual({ ok: false, error: "invalid" })
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(await submitReportToService(ctx(reply({}, 401)), body, null)).toEqual({ ok: false, error: "config" })
    expect(await submitReportToService(ctx(reply({}, 403)), body, null)).toEqual({ ok: false, error: "config" })
    spy.mockRestore()
    expect(await submitReportToService(ctx(reply({}, 503)), body, null)).toEqual({ ok: false, error: "unavailable" })
    const boom = vi.fn(async () => { throw new Error("net") }) as unknown as typeof fetch
    expect(await submitReportToService(ctx(boom), body, null)).toEqual({ ok: false, error: "unavailable" })
  })

  it("an answer without a ref is not a success", async () => {
    expect(await submitReportToService(ctx(reply({ status: "received" })), body, null)).toEqual({ ok: false, error: "unavailable" })
  })
})

describe("listMyReports", () => {
  it("encodes the reporter and normalises rows", async () => {
    const f = reply({
      reports: [
        { ref: "R-1", title: "t", status: "in-progress", kind: "bug", updatedAt: "2026-12-01T00:00:00Z", issueUrl: "https://g/1" },
        { ref: "R-2", status: "weird" },
        { title: "no ref" },
      ],
    })
    const res = await listMyReports(ctx(f), "user/1 x")
    const url = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![0] as string
    expect(url).toBe("https://svc.test/v1/reports/mine?reporter=user%2F1%20x")
    expect(res).toMatchObject({ ok: true })
    const reports = (res as { reports: { ref: string; status: string }[] }).reports
    expect(reports.map((r) => [r.ref, r.status])).toEqual([["R-1", "in-progress"], ["R-2", "open"]])
  })
})

describe("uploads", () => {
  it("checks type and size before a round trip", () => {
    expect(checkUpload({ type: "image/jpeg", size: 1000 })).toEqual({ ok: true })
    expect(checkUpload({ type: "image/png", size: 3 * 1024 * 1024 })).toEqual({ ok: false, error: "too-large" })
    expect(checkUpload({ type: "audio/webm;codecs=opus", size: 2000 })).toEqual({ ok: true })
    expect(checkUpload({ type: "text/html", size: 1 })).toEqual({ ok: false, error: "unsupported" })
  })

  it("forwards multipart without a content-type header (the boundary is set by fetch)", async () => {
    const f = reply({ key: "uploads/hogwarts/20261202/a.jpg" }, 201)
    const res = await uploadToService(ctx(f), new Blob(["x"], { type: "image/jpeg" }), "s.jpg")
    expect(res).toEqual({ ok: true, key: "uploads/hogwarts/20261202/a.jpg" })
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe("https://svc.test/v1/uploads")
    expect((init.headers as Headers).get("content-type")).toBeNull()
    expect(init.body).toBeInstanceOf(FormData)
  })

  it("browser helper returns null on failure", async () => {
    expect(await uploadReportFile("/api/report/upload", new Blob(["x"]), "a.jpg", reply({}, 500))).toBeNull()
    expect(await uploadReportFile("/api/report/upload", new Blob(["x"]), "a.jpg", reply({ key: "k" }))).toBe("k")
  })
})

describe("route helpers", () => {
  const config = {
    getReporter: () => null,
    serviceUrl: env.url,
    appId: env.appId,
    appKey: env.appKey,
    resolveMobileReporter: (req: Request) =>
      req.headers.get("authorization") === "Bearer good" ? { id: "m1", tenantId: "s9" } : null,
  }

  it("upload route returns the key", async () => {
    const f = reply({ key: "k1" }, 201)
    const POST = createReportUploadRoute({ config, fetch: f })
    const form = new FormData()
    form.set("file", new File(["x"], "s.jpg", { type: "image/jpeg" }))
    const res = await POST(new Request("https://app.test/api/report/upload", { method: "POST", body: form }))
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ key: "k1" })
  })

  it("upload route 422s a request with no file", async () => {
    const POST = createReportUploadRoute({ config, fetch: reply({}) })
    const res = await POST(new Request("https://app.test/u", { method: "POST", body: new FormData() }))
    expect(res.status).toBe(422)
  })

  it("mobile route: no bearer = 401, bearer = identity from the callback", async () => {
    const f = reply({ ref: "R-9", status: "received" })
    const { POST, GET } = createMobileReportRoute({ config, fetch: f })
    const anon = await POST(new Request("https://app.test/api/report", { method: "POST", body: JSON.stringify(body) }))
    expect(anon.status).toBe(401)

    const ok = await POST(
      new Request("https://app.test/api/report", {
        method: "POST",
        headers: { authorization: "Bearer good", "content-type": "application/json" },
        body: JSON.stringify({ ...body, reporter: { id: "evil" } }),
      })
    )
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ ref: "R-9", status: "received" })
    const sent = JSON.parse(((f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![1] as RequestInit).body as string)
    expect(sent.reporter).toEqual({ id: "m1" })
    expect(sent.tenantId).toBe("s9")

    expect((await GET(new Request("https://app.test/api/report"))).status).toBe(401)
  })

  it("mobile route can allow anonymous reports", async () => {
    const { POST } = createMobileReportRoute({ config, fetch: reply({ ref: "R-1", status: "received" }), allowAnonymous: true })
    const res = await POST(new Request("https://app.test/r", { method: "POST", body: JSON.stringify(body) }))
    expect(res.status).toBe(200)
  })

  it("a missing env answers 500 config, not a crash", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const POST = createReportUploadRoute({ config: { getReporter: () => null }, fetch: reply({}) })
    const form = new FormData()
    form.set("file", new File(["x"], "s.jpg", { type: "image/jpeg" }))
    const saved = { ...process.env }
    delete process.env.REPORT_SERVICE_URL
    const res = await POST(new Request("https://app.test/u", { method: "POST", body: form }))
    Object.assign(process.env, saved)
    spy.mockRestore()
    expect(res.status).toBe(500)
  })
})

describe("pickRecorderMime", () => {
  it("prefers webm/opus, falls back to mp4, null when nothing records", () => {
    expect(pickRecorderMime(() => true)).toBe("audio/webm;codecs=opus")
    expect(pickRecorderMime((m) => m === "audio/mp4")).toBe("audio/mp4")
    expect(pickRecorderMime(() => false)).toBeNull()
  })
})
