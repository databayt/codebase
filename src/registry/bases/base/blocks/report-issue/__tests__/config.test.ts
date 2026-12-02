import { describe, expect, it } from "vitest"

import {
  ReportConfigError,
  defineReportConfig,
  resolveServiceEnv,
} from "../lib/report-client/config"

const env = {
  REPORT_SERVICE_URL: "https://report.databayt.org/\n",
  REPORT_APP_ID: " hogwarts ",
  REPORT_APP_KEY: "key\n",
}

describe("resolveServiceEnv", () => {
  it("trims values and the trailing slash", () => {
    expect(resolveServiceEnv({}, env)).toEqual({
      url: "https://report.databayt.org",
      appId: "hogwarts",
      appKey: "key",
    })
  })
  it("lets the config override env", () => {
    expect(resolveServiceEnv({ appId: "kun" }, env).appId).toBe("kun")
  })
  it("names everything that is missing", () => {
    expect(() => resolveServiceEnv({}, {})).toThrow(
      /REPORT_SERVICE_URL is not set; REPORT_APP_ID is not set; REPORT_APP_KEY is not set/
    )
  })
  it("refuses plain http except on localhost", () => {
    expect(() => resolveServiceEnv({}, { ...env, REPORT_SERVICE_URL: "http://r.example" })).toThrow(ReportConfigError)
    expect(resolveServiceEnv({}, { ...env, REPORT_SERVICE_URL: "http://localhost:8787" }).url).toBe("http://localhost:8787")
  })
  it("refuses a malformed url", () => {
    expect(() => resolveServiceEnv({}, { ...env, REPORT_SERVICE_URL: "not a url" })).toThrow(/valid URL/)
  })
})

describe("defineReportConfig", () => {
  it("requires getReporter", () => {
    expect(() => defineReportConfig({} as never)).toThrow(/getReporter/)
    expect(() =>
      defineReportConfig({ getReporter: () => null, resolveMobileReporter: 1 as never })
    ).toThrow(/resolveMobileReporter/)
  })
  it("returns the config", () => {
    const c = { getReporter: () => null }
    expect(defineReportConfig(c)).toBe(c)
  })
})
