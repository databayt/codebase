import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  clearConsoleErrors,
  describeError,
  getConsoleErrors,
  installConsoleBuffer,
  pushConsoleError,
} from "../lib/report-client/console-buffer"

function fakeWindow() {
  const listeners: Record<string, (e: never) => void> = {}
  const original = vi.fn()
  return {
    original,
    listeners,
    win: {
      console: { error: original },
      addEventListener: (type: string, fn: (e: never) => void) => {
        listeners[type] = fn
      },
    },
  }
}

describe("console buffer", () => {
  beforeEach(() => clearConsoleErrors())

  it("keeps the last 20 and sends the newest 10", () => {
    for (let i = 0; i < 25; i++) pushConsoleError(`err ${i}`)
    expect(getConsoleErrors(100)).toHaveLength(20)
    expect(getConsoleErrors()).toEqual(
      Array.from({ length: 10 }, (_, i) => `err ${i + 15}`)
    )
  })

  it("truncates to 300 chars and ignores blanks", () => {
    pushConsoleError("x".repeat(1000))
    pushConsoleError("   ")
    expect(getConsoleErrors()).toHaveLength(1)
    expect(getConsoleErrors()[0]).toHaveLength(300)
  })

  it("installs once and still calls the original console.error", () => {
    const { win, original, listeners } = fakeWindow()
    expect(installConsoleBuffer(win)).toBe(true)
    expect(installConsoleBuffer(win)).toBe(false)
    win.console.error("boom", new Error("bad thing"))
    expect(original).toHaveBeenCalledTimes(1)
    expect(getConsoleErrors()[0]).toContain("boom Error: bad thing")

    listeners.error!({ message: "Script error at x" } as never)
    listeners.unhandledrejection!({ reason: new Error("nope") } as never)
    const all = getConsoleErrors().join("|")
    expect(all).toContain("Script error at x")
    expect(all).toContain("Unhandled rejection: Error: nope")
  })

  it("describes non-error values safely", () => {
    expect(describeError({ a: 1 })).toBe('{"a":1}')
    const cyclic: Record<string, unknown> = {}
    cyclic.self = cyclic
    expect(typeof describeError(cyclic)).toBe("string")
  })
})
