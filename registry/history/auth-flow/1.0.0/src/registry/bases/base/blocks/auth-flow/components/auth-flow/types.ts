import type * as React from "react"

export type AuthView = "sign-in" | "sign-up" | "forgot-password" | "reset-password" | "code"

export type AuthResult = { ok: true } | { ok: false; error?: string }
/** `code: true` asks for a one-time code before the person is let in. */
export type CredentialResult = AuthResult | { ok: false; error?: string; code: true }

export type AuthProvider = { id: string; label: string; icon?: React.ReactNode }

export type AuthActions = {
  signIn?: (input: { email: string; password: string }) => Promise<CredentialResult>
  signUp?: (input: {
    name: string
    email: string
    password: string
    /** The same for the same name and email until it succeeds: create one account. */
    idempotencyKey: string
  }) => Promise<CredentialResult>
  requestReset?: (input: { email: string }) => Promise<AuthResult>
  /** The reset token stays in your code: close over it. */
  resetPassword?: (input: { password: string }) => Promise<AuthResult>
  /** `email` is empty when the code view was opened on its own. */
  verifyCode?: (input: { email: string; code: string }) => Promise<AuthResult>
  resendCode?: (input: { email: string }) => Promise<AuthResult>
  onProvider?: (id: string) => void | Promise<void | AuthResult>
}
