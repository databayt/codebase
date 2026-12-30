"use client"

import * as React from "react"
import { useParams } from "next/navigation"

import { cn } from "@/lib/utils"

import { fill } from "./checks"
import { CodeStep } from "./code-step"
import { AUTH_FLOW_DICTIONARY, type AuthFlowLang, type AuthFlowStrings } from "./dictionary"
import { Credentials, type FormProps } from "./forms"
import { ForgotPassword, Notice, ResetPassword } from "./recovery"
import type { AuthActions, AuthProvider, AuthView } from "./types"

export type AuthFlowProps = AuthActions & {
  /** Leave out to let the block keep the view itself. */
  view?: AuthView
  defaultView?: AuthView
  onViewChange?: (view: AuthView) => void
  /** Called once the person is through, with the view that finished. */
  onSuccess?: (view: AuthView) => void
  providers?: AuthProvider[]
  defaultEmail?: string
  codeLength?: number
  /** Seconds before another code can be asked for. */
  resendAfter?: number
  minPassword?: number
  /** Defaults to the `[lang]` route param, then English. */
  lang?: AuthFlowLang
  strings?: Partial<AuthFlowStrings>
  className?: string
}

const NEEDS: Record<AuthView, keyof AuthActions> = {
  "sign-in": "signIn",
  "sign-up": "signUp",
  "forgot-password": "requestReset",
  "reset-password": "resetPassword",
  code: "verifyCode",
}

export function AuthFlow({
  view,
  defaultView = "sign-in",
  onViewChange,
  onSuccess,
  providers,
  defaultEmail = "",
  codeLength = 6,
  resendAfter = 60,
  minPassword = 8,
  lang,
  strings,
  className,
  ...actions
}: AuthFlowProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...AUTH_FLOW_DICTIONARY[locale], ...strings }
  const [own, setOwn] = React.useState(defaultView)
  const asked = view ?? own
  // A view whose call was left out does not exist.
  const shown = actions[NEEDS[asked]]
    ? asked
    : (Object.keys(NEEDS) as AuthView[]).find((name) => actions[NEEDS[name]])
  const [email, setEmail] = React.useState(defaultEmail)
  const [done, setDone] = React.useState<AuthView | null>(null)
  const [before, setBefore] = React.useState(shown)
  if (before !== shown) {
    setBefore(shown)
    setDone(null)
  }

  const heading = React.useRef<HTMLHeadingElement>(null)
  const focused = React.useRef(shown)
  React.useEffect(() => {
    if (focused.current === shown) return
    focused.current = shown
    heading.current?.focus()
  }, [shown])

  if (!shown) return null

  const go = (next: AuthView) => {
    setOwn(next)
    onViewChange?.(next)
  }
  const form: FormProps = {
    t,
    actions,
    email,
    setEmail,
    go,
    succeed() {
      // The reset form has its own closing words.
      if (shown !== "reset-password") setDone(shown)
      onSuccess?.(shown)
    },
  }
  const titles: Record<AuthView, [string, string]> = {
    "sign-in": [t.signInTitle, t.signInHint],
    "sign-up": [t.signUpTitle, t.signUpHint],
    "forgot-password": [t.forgotTitle, t.forgotHint],
    "reset-password": [t.resetTitle, t.resetHint],
    code: [
      t.codeTitle,
      fill(email ? t.codeHintEmail : t.codeHint, { count: codeLength, email: email.trim() }),
    ],
  }
  const [title, hint] = titles[shown]

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-slot="auth-flow"
      data-view={shown}
      className={cn(
        "mx-auto flex w-full max-w-sm flex-col gap-6 rounded-xl border bg-card p-6 text-start text-card-foreground",
        className
      )}
    >
      <div className="flex flex-col gap-1 text-center">
        <h2 ref={heading} tabIndex={-1} className="m-0 rounded-md text-xl font-semibold outline-none">
          {title}
        </h2>
        <div className="text-sm break-words text-muted-foreground">{hint}</div>
      </div>
      {done === shown ? (
        <Notice title={t.doneTitle} body={t.doneBody} />
      ) : shown === "sign-in" || shown === "sign-up" ? (
        <Credentials key={shown} view={shown} providers={providers} minPassword={minPassword} {...form} />
      ) : shown === "forgot-password" ? (
        <ForgotPassword {...form} />
      ) : shown === "reset-password" ? (
        <ResetPassword {...form} minPassword={minPassword} />
      ) : (
        <CodeStep {...form} length={codeLength} resendAfter={resendAfter} />
      )}
    </div>
  )
}
