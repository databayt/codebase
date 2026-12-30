"use client"

import * as React from "react"
import { Paperclip, RotateCw, SendHorizontal, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { MessengerStrings } from "./dictionary"
import type { Row } from "./logic"
import type { Messenger } from "./use-messenger"

export type ComposerProps = {
  conversationId: string
  state: Messenger
  t: MessengerStrings
  /** The message being answered, while it still exists. */
  reply?: Row
  replyName?: string
  canAttach: boolean
  input: React.RefObject<HTMLTextAreaElement | null>
}

export function Composer({
  conversationId,
  state,
  t,
  reply,
  replyName,
  canAttach,
  input,
}: ComposerProps) {
  const picker = React.useRef<HTMLInputElement>(null)
  const draft = state.draftOf(conversationId)
  const waiting = draft.files.some((f) => f.state !== "done")
  const empty = !draft.text.trim() && !draft.files.length

  function submit() {
    state.submit(conversationId, reply?.id)
    input.current?.focus()
  }

  return (
    <form
      className="border-t p-2"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {reply && (
        <div className="mb-2 flex items-center gap-2 border-s-2 border-primary ps-2 text-xs">
          <div className="min-w-0 flex-1">
            <div className="font-medium">{t.replyingTo.replace("{name}", replyName ?? "")}</div>
            <div dir="auto" className="truncate text-muted-foreground">
              {reply.text || reply.attachments?.[0]?.name}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t.cancelReply}
            onClick={() => {
              state.setReply(conversationId)
              input.current?.focus()
            }}
          >
            <X />
          </Button>
        </div>
      )}
      {draft.files.length > 0 && (
        <ul className="m-0 mb-2 flex list-none flex-wrap gap-2 p-0">
          {draft.files.map((f) => (
            <li
              key={f.key}
              className={cn(
                "m-0 flex max-w-full items-center gap-1 rounded-lg border ps-2 text-xs",
                f.state === "failed" && "border-destructive text-destructive"
              )}
            >
              <span className="max-w-32 truncate">{f.file.name}</span>
              {f.state !== "done" && (
                <span role="status">
                  {f.state === "uploading" ? t.uploading : (f.error ?? t.uploadFailed)}
                </span>
              )}
              {f.state === "failed" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t.retryUpload.replace("{name}", f.file.name)}
                  onClick={() => {
                    state.retryFile(conversationId, f)
                    input.current?.focus()
                  }}
                >
                  <RotateCw />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t.removeFile.replace("{name}", f.file.name)}
                onClick={() => {
                  state.removeFile(conversationId, f.key)
                  input.current?.focus()
                }}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {waiting && <div className="mb-1 text-xs text-muted-foreground">{t.waitUploads}</div>}
      <div className="flex items-end gap-2">
        {canAttach && (
          <>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                state.addFiles(conversationId, [...(event.target.files ?? [])])
                event.target.value = ""
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t.attach}
              onClick={() => picker.current?.click()}
            >
              <Paperclip />
            </Button>
          </>
        )}
        <Textarea
          ref={input}
          rows={1}
          dir="auto"
          value={draft.text}
          aria-label={t.write}
          placeholder={t.write}
          className="max-h-32 min-h-9 min-w-0 flex-1 resize-none"
          onChange={(event) => state.setText(conversationId, event.target.value)}
          onKeyDown={(event) => {
            // Enter that only picks a word in an input method must not send.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
            // Safari ends the composition first, and marks that Enter with this code.
            if (event.keyCode === 229) return
            event.preventDefault()
            submit()
          }}
        />
        <Button type="submit" size="icon" aria-label={t.send} disabled={empty || waiting}>
          <SendHorizontal className="rtl:rotate-180" />
        </Button>
      </div>
    </form>
  )
}
