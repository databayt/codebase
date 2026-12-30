"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { KeyRound } from "lucide-react"

import {
  AuthFlow,
  type AuthView,
} from "@/registry/bases/base/blocks/auth-flow/components/auth-flow"

const TEXT = {
  en: {
    provider: "Continue with a passkey",
    hint: "Demo: any email works. The password “wrong-password” is refused, an address starting with “code” asks for the code 123456.",
    views: { "sign-in": "Sign in", "sign-up": "Sign up", "forgot-password": "Forgot", "reset-password": "Reset", code: "Code" },
  },
  ar: {
    provider: "المتابعة بمفتاح مرور",
    hint: "تجربة: أي بريد يصلح. كلمة المرور «wrong-password» مرفوضة، والبريد الذي يبدأ بكلمة «code» يطلب الرمز 123456.",
    views: { "sign-in": "دخول", "sign-up": "تسجيل", "forgot-password": "نسيان", "reset-password": "تعيين", code: "الرمز" },
  },
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 600))

export default function AuthFlowDemo() {
  const params = useParams<{ lang?: string }>()
  const t = TEXT[params?.lang === "ar" ? "ar" : "en"]
  const [view, setView] = React.useState<AuthView>("sign-in")
  const ok = async () => {
    await pause()
    return { ok: true as const }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3 p-4">
      <AuthFlow
        view={view}
        onViewChange={setView}
        providers={[{ id: "passkey", label: t.provider, icon: <KeyRound className="size-4" /> }]}
        onProvider={ok}
        signIn={async ({ email, password }) => {
          await pause()
          if (password === "wrong-password") return { ok: false }
          return email.startsWith("code") ? { ok: false, code: true } : { ok: true }
        }}
        signUp={async ({ email }) => {
          await pause()
          return email.startsWith("code") ? { ok: false, code: true } : { ok: true }
        }}
        requestReset={ok}
        resetPassword={ok}
        verifyCode={async ({ code }) => {
          await pause()
          return { ok: code === "123456" }
        }}
        resendCode={ok}
      />
      <div role="group" className="flex flex-wrap justify-center gap-1">
        {(Object.keys(t.views) as AuthView[]).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={view === name}
            onClick={() => setView(name)}
            className="min-h-9 rounded-md px-2.5 text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted aria-pressed:text-foreground"
          >
            {t.views[name]}
          </button>
        ))}
      </div>
      <div className="text-center text-xs text-muted-foreground">{t.hint}</div>
    </div>
  )
}
