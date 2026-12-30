"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"

import { fill, looksLikeEmail, newKey } from "./checks"
import type { AuthFlowStrings } from "./dictionary"
import { Field, PasswordField } from "./fields"
import type { AuthActions, AuthProvider, AuthView } from "./types"
import { useAttempt } from "./use-attempt"

export type FormProps = {
  t: AuthFlowStrings
  actions: AuthActions
  email: string
  setEmail: (email: string) => void
  go: (view: AuthView) => void
  succeed: () => void
}

export function Submit({ busy, label, t }: { busy: boolean; label: string; t: AuthFlowStrings }) {
  return (
    <Button type="submit" aria-disabled={busy} className="h-11 w-full">
      {busy && <Loader2 aria-hidden className="motion-safe:animate-spin" />}
      {busy ? t.working : label}
    </Button>
  )
}

export function Failure({ message }: { message: string }) {
  return message ? (
    <div role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
      {message}
    </div>
  ) : null
}

export function ViewLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <Button type="button" variant="link" onClick={onClick} className="h-11 px-1">
      {children}
    </Button>
  )
}

/** Stops the page reload and moves focus to the first field that needs work. */
export function focusInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
}

type CredentialsProps = FormProps & {
  view: "sign-in" | "sign-up"
  providers?: AuthProvider[]
  minPassword: number
}

export function Credentials({
  t,
  view,
  actions,
  email,
  setEmail,
  go,
  succeed,
  providers,
  minPassword,
}: CredentialsProps) {
  const { busy, error, setError, run } = useAttempt()
  const [problems, setProblems] = React.useState<Partial<Record<string, string>>>({})
  const joining = view === "sign-up"
  const keys = React.useRef(new Map<string, string>())
  const other: AuthView = joining ? "sign-in" : "sign-up"

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    // Read from the form, so the password is never held in state.
    const data = new FormData(form)
    const name = String(data.get("name") ?? "").trim()
    const address = String(data.get("email") ?? "").trim()
    const password = String(data.get("password") ?? "")
    const found = {
      name: joining && !name ? t.needName : undefined,
      email: looksLikeEmail(address) ? undefined : t.needEmail,
      password: !password
        ? t.needPassword
        : joining && password.length < minPassword
          ? fill(t.shortPassword, { count: minPassword })
          : undefined,
    }
    setProblems(found)
    if (Object.values(found).some(Boolean)) return focusInvalid(form)
    // Never from the password: the key may end up in your logs.
    const signature = JSON.stringify([name, address.toLowerCase()])
    const idempotencyKey = keys.current.get(signature) ?? newKey()
    keys.current.set(signature, idempotencyKey)
    void run(
      "form",
      () =>
        joining
          ? actions.signUp!({ name, email: address, password, idempotencyKey })
          : actions.signIn!({ email: address, password }),
      (answer) => {
        if (answer?.ok || (answer && answer.code)) keys.current.delete(signature)
        if (answer?.ok) {
          form.reset()
          succeed()
        } else if (answer && answer.code && actions.verifyCode) {
          form.reset()
          go("code")
        } else setError(answer?.error || (joining ? t.signUpFailed : t.signInFailed))
      }
    )
  }

  const provide = (id: string) =>
    void run(
      id,
      () => actions.onProvider!(id),
      (answer) => {
        if (!answer) return
        if (answer.ok) succeed()
        else setError(answer.error || t.providerFailed)
      }
    )

  return (
    <div className="flex flex-col gap-4">
      {/* post: a submit before hydration must not put the password in the address. */}
      <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-4">
        {joining && (
          <Field name="name" label={t.name} error={problems.name} autoComplete="name" maxLength={100} />
        )}
        <Field
          name="email"
          type="email"
          label={t.email}
          error={problems.email}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete={joining ? "email" : "username"}
          autoCapitalize="none"
          spellCheck={false}
          dir="ltr"
        />
        <PasswordField
          t={t}
          name="password"
          label={t.password}
          error={problems.password}
          hint={joining ? fill(t.passwordRule, { count: minPassword }) : undefined}
          autoComplete={joining ? "new-password" : "current-password"}
        />
        {!joining && actions.requestReset && (
          <div className="-my-2 flex justify-end">
            <ViewLink onClick={() => !busy && go("forgot-password")}>{t.forgotLink}</ViewLink>
          </div>
        )}
        <Failure message={error} />
        <Submit t={t} busy={busy === "form"} label={joining ? t.signUp : t.signIn} />
      </form>
      {providers && providers.length > 0 && actions.onProvider && (
        <>
          <div className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            {t.or}
          </div>
          {providers.map((provider) => (
            <Button
              key={provider.id}
              type="button"
              variant="outline"
              aria-disabled={busy !== null}
              onClick={() => provide(provider.id)}
              className="h-11 w-full"
            >
              {busy === provider.id ? (
                <Loader2 aria-hidden className="motion-safe:animate-spin" />
              ) : (
                provider.icon && <span aria-hidden>{provider.icon}</span>
              )}
              {provider.label}
            </Button>
          ))}
        </>
      )}
      {(joining ? actions.signIn : actions.signUp) && (
        <ViewLink onClick={() => !busy && go(other)}>{joining ? t.haveAccount : t.toSignUp}</ViewLink>
      )}
    </div>
  )
}
