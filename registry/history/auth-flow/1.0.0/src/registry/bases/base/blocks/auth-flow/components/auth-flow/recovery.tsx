"use client"

import * as React from "react"
import { CircleCheck, MailCheck } from "lucide-react"

import { fill, looksLikeEmail } from "./checks"
import { Field, PasswordField } from "./fields"
import { Failure, focusInvalid, Submit, ViewLink, type FormProps } from "./forms"
import { useAttempt } from "./use-attempt"

export function Notice({
  title,
  body,
  icon: Icon = CircleCheck,
}: {
  title: string
  body: string
  icon?: typeof CircleCheck
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => ref.current?.focus(), [])
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="flex flex-col items-center gap-2 rounded-md text-center outline-none"
    >
      <Icon aria-hidden className="size-10 text-primary" />
      <div className="font-medium">{title}</div>
      <div className="text-sm break-words text-muted-foreground">{body}</div>
    </div>
  )
}

export function ForgotPassword({ t, actions, email, setEmail, go }: FormProps) {
  const { busy, error, setError, run } = useAttempt()
  const [problem, setProblem] = React.useState<string>()
  const [sent, setSent] = React.useState("")
  const back = actions.signIn && (
    <ViewLink onClick={() => !busy && go("sign-in")}>{t.backToSignIn}</ViewLink>
  )

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <Notice icon={MailCheck} title={t.sentTitle} body={fill(t.sentBody, { email: sent })} />
        {back}
      </div>
    )
  }

  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const address = email.trim()
        const found = looksLikeEmail(address) ? undefined : t.needEmail
        setProblem(found)
        if (found) return focusInvalid(form)
        void run(
          "form",
          () => actions.requestReset!({ email: address }),
          (answer) => {
            if (answer?.ok) setSent(address)
            // Your sentence is not shown here: it could tell who has an account.
            else setError(t.forgotFailed)
          }
        )
      }}
    >
      <Field
        name="email"
        type="email"
        label={t.email}
        error={problem}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        dir="ltr"
      />
      <Failure message={error} />
      <Submit t={t} busy={busy !== null} label={t.sendLink} />
      {back}
    </form>
  )
}

export function ResetPassword({
  t,
  actions,
  email,
  go,
  succeed,
  minPassword,
}: FormProps & { minPassword: number }) {
  const { busy, error, setError, run } = useAttempt()
  const [problems, setProblems] = React.useState<{ password?: string; repeat?: string }>({})
  const [done, setDone] = React.useState(false)
  const back = actions.signIn && (
    <ViewLink onClick={() => !busy && go("sign-in")}>{t.backToSignIn}</ViewLink>
  )

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <Notice title={t.resetDoneTitle} body={t.resetDoneBody} />
        {back}
      </div>
    )
  }

  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        const password = String(data.get("password") ?? "")
        const found = {
          password:
            password.length < minPassword
              ? fill(t.shortPassword, { count: minPassword })
              : undefined,
          repeat: data.get("repeat") === password ? undefined : t.mismatch,
        }
        setProblems(found)
        if (found.password || found.repeat) return focusInvalid(form)
        void run(
          "form",
          () => actions.resetPassword!({ password }),
          (answer) => {
            if (!answer?.ok) return setError(answer?.error || t.resetFailed)
            form.reset()
            setDone(true)
            succeed()
          }
        )
      }}
    >
      {/* Tells a password manager which account is changing. */}
      {email && <input type="email" autoComplete="username" value={email} readOnly hidden />}
      <PasswordField
        t={t}
        name="password"
        label={t.newPassword}
        error={problems.password}
        hint={fill(t.passwordRule, { count: minPassword })}
        autoComplete="new-password"
      />
      <PasswordField
        t={t}
        name="repeat"
        label={t.repeatPassword}
        error={problems.repeat}
        autoComplete="new-password"
      />
      <Failure message={error} />
      <Submit t={t} busy={busy !== null} label={t.savePassword} />
      {back}
    </form>
  )
}
