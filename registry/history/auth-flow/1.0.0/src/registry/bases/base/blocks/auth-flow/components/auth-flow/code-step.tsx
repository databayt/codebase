"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"

import { fill, readCode } from "./checks"
import { Field } from "./fields"
import { Failure, focusInvalid, Submit, ViewLink, type FormProps } from "./forms"
import { useAttempt } from "./use-attempt"

/** Seconds left of a wait that starts again whenever `round` changes. */
function useCountdown(seconds: number) {
  const [round, setRound] = React.useState(0)
  const [left, setLeft] = React.useState(seconds)
  React.useEffect(() => {
    // Measured from a deadline: timers in a hidden tab run late.
    const end = Date.now() + seconds * 1000
    const timer = setInterval(() => {
      const rest = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(rest)
      if (!rest) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [seconds, round])
  return [
    left,
    () => {
      setLeft(seconds)
      setRound((n) => n + 1)
    },
  ] as const
}

export function CodeStep({
  t,
  actions,
  email,
  go,
  succeed,
  length,
  resendAfter,
}: FormProps & { length: number; resendAfter: number }) {
  const { busy, error, setError, run } = useAttempt()
  const [code, setCode] = React.useState("")
  const [problem, setProblem] = React.useState<string>()
  const [resent, setResent] = React.useState(false)
  const [left, restart] = useCountdown(resendAfter)

  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const found = code.length === length ? undefined : fill(t.needCode, { count: length })
        setProblem(found)
        if (found) return focusInvalid(form)
        setResent(false)
        void run(
          "verify",
          () => actions.verifyCode!({ email: email.trim(), code }),
          (answer) => {
            if (answer?.ok) {
              setCode("")
              succeed()
            } else {
              setError(answer?.error || t.codeFailed)
              form.querySelector("input")?.select()
            }
          }
        )
      }}
    >
      {/* One input, no maxLength: a pasted "123 456" must survive to be cleaned. */}
      <Field
        label={t.code}
        error={problem}
        value={code}
        onChange={(event) => {
          setCode(readCode(event.target.value, length))
          setProblem(undefined)
        }}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        dir="ltr"
        className="text-center font-mono text-xl tracking-[0.5em]"
      />
      <Failure message={error} />
      <Submit t={t} busy={busy === "verify"} label={t.verify} />
      {actions.resendCode && (
        <div className="flex flex-col items-center gap-1 text-sm">
          {left > 0 ? (
            <div className="flex min-h-11 items-center text-center text-muted-foreground tabular-nums">
              {fill(t.resendIn, { seconds: left })}
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              aria-disabled={busy !== null}
              className="h-11"
              onClick={() => {
                setResent(false)
                void run(
                  "resend",
                  () => actions.resendCode!({ email: email.trim() }),
                  (answer) => {
                    if (!answer?.ok) return setError(answer?.error || t.resendFailed)
                    setCode("")
                    setResent(true)
                    restart()
                  }
                )
              }}
            >
              {t.resend}
            </Button>
          )}
          <div role="status" className="text-muted-foreground empty:hidden">
            {resent ? t.resent : ""}
          </div>
        </div>
      )}
      {actions.signIn && (
        <ViewLink onClick={() => !busy && go("sign-in")}>{t.backToSignIn}</ViewLink>
      )}
    </form>
  )
}
