"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import type { Hero10Dictionary } from "@/registry/bases/base/blocks/hero-10/components/hero-10"

export function Hero10Claim({
  claim,
  onClaim,
}: {
  claim: Hero10Dictionary["claim"]
  onClaim?: (handle: string) => void
}) {
  const id = React.useId()
  const input = React.useRef<HTMLInputElement>(null)
  const [handle, setHandle] = React.useState("")
  const [status, setStatus] = React.useState<"idle" | "missing" | "done">("idle")

  return (
    <form
      noValidate
      className="w-full max-w-lg"
      onSubmit={(event) => {
        event.preventDefault()
        if (!handle) {
          setStatus("missing")
          input.current?.focus()
          return
        }
        setStatus("done")
        onClaim?.(handle)
      }}
    >
      <label htmlFor={id} className="sr-only">
        {claim.label}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        {/* An address reads left to right in every locale. */}
        <InputGroup dir="ltr" className="h-12 flex-1 bg-background">
          <InputGroupAddon>
            <InputGroupText id={`${id}-prefix`}>
              <bdi dir="ltr">{claim.prefix}</bdi>
            </InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            id={id}
            value={handle}
            onChange={(event) => {
              setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))
              setStatus("idle")
            }}
            placeholder={claim.placeholder}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={30}
            aria-invalid={status === "missing" || undefined}
            aria-describedby={`${id}-prefix ${id}-note`}
          />
        </InputGroup>
        <Button type="submit" size="lg" className="h-12 px-6">
          {claim.button}
        </Button>
      </div>
      <p
        id={`${id}-note`}
        role="status"
        className={
          status === "missing"
            ? "mt-2 text-sm text-destructive"
            : "mt-2 text-sm text-muted-foreground"
        }
      >
        {status === "missing"
          ? claim.required
          : status === "done"
            ? claim.success.replace("{handle}", `\u2066${claim.prefix}${handle}\u2069`)
            : claim.hint}
      </p>
    </form>
  )
}
