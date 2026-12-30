"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowUp, MessageCircle, SquarePen, Square, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { CHATBOT_DICTIONARY, type ChatbotLang, type ChatbotStrings } from "./dictionary"
import { MessageList } from "./message-list"
import { useChat, type UseChatOptions } from "./use-chat"

export type ChatbotProps = Omit<UseChatOptions, "onAnswer"> & {
  /** Questions offered in an empty chat, already in the reader's language. */
  suggestions?: string[]
  defaultOpen?: boolean
  maxLength?: number
  /** Defaults to the `[lang]` route param, then English. */
  lang?: ChatbotLang
  strings?: Partial<ChatbotStrings>
  /** Goes on the launcher and the panel, for moving them off other fixed things. */
  className?: string
}

const PHONE = "(max-width: 639px)"
const never = () => () => {}
const isPhone = () => window.matchMedia(PHONE).matches

export function Chatbot({
  suggestions = [],
  defaultOpen = false,
  maxLength = 4000,
  lang,
  strings,
  className,
  ...options
}: ChatbotProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const t = { ...CHATBOT_DICTIONARY[locale], ...strings }
  const dir = locale === "ar" ? "rtl" : "ltr"

  const [open, setOpen] = React.useState(defaultOpen)
  // Lives here, so closing the panel keeps what was being written.
  const [draft, setDraft] = React.useState("")
  const [said, setSaid] = React.useState("")
  const chat = useChat({
    ...options,
    // A repeat of the same text would not be read again.
    onAnswer: (answer) => {
      // Screen readers would spell out the marks.
      const text = answer.replaceAll("**", "").replaceAll("`", "")
      setSaid((last) => (last === text ? `${text}\u00a0` : text))
    },
  })

  const ready = React.useSyncExternalStore(never, () => true, () => false)
  const phone = React.useSyncExternalStore(never, isPhone, () => false)
  const id = React.useId()
  const panel = React.useRef<HTMLDivElement>(null)
  const launcher = React.useRef<HTMLButtonElement>(null)
  const input = React.useRef<HTMLTextAreaElement>(null)
  const pinnedRef = React.useRef(true)

  const was = React.useRef(open)
  React.useEffect(() => {
    if (was.current === open) return
    was.current = open
    if (!open) return launcher.current?.focus()
    // On a phone a focused field opens the keyboard over the welcome.
    if (isPhone()) panel.current?.focus()
    else input.current?.focus()
  }, [open])

  function ask(text: string) {
    pinnedRef.current = true
    setSaid("")
    return chat.submit(text)
  }

  function send() {
    if (ask(draft)) setDraft("")
    input.current?.focus()
  }

  function onKeyDown(event: React.KeyboardEvent) {
    // Keys that belong to an input method are not commands.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === "Escape") {
      event.stopPropagation()
      setOpen(false)
    }
    // The panel covers a phone screen, so Tab stays inside it.
    if (event.key === "Tab" && isPhone()) {
      const stops = [
        ...panel.current!.querySelectorAll<HTMLElement>(
          "button:not(:disabled), a[href], textarea, [tabindex='0']"
        ),
      ]
      const edge = event.shiftKey ? stops[0] : stops.at(-1)
      if (document.activeElement === edge || document.activeElement === panel.current) {
        event.preventDefault()
        ;(event.shiftKey ? stops.at(-1) : stops[0])?.focus()
      }
    }
  }

  return (
    <div dir={dir} data-slot="chatbot" className="text-start">
      <div role="status" className="sr-only">
        {said}
      </div>

      {!open && (
        <Button
          ref={launcher}
          type="button"
          aria-label={t.open}
          aria-expanded={false}
          onClick={() => {
            pinnedRef.current = true
            setOpen(true)
          }}
          className={cn("fixed end-4 bottom-4 z-50 size-14 rounded-full shadow-lg", className)}
        >
          <MessageCircle className="size-6" aria-hidden />
        </Button>
      )}

      {open && (
        <div
          ref={panel}
          id={id}
          role="dialog"
          aria-modal={phone || undefined}
          aria-labelledby={`${id}-title`}
          tabIndex={-1}
          onKeyDown={onKeyDown}
          className={cn(
            "fixed inset-0 z-50 flex flex-col overflow-hidden bg-background text-foreground outline-none",
            "sm:inset-auto sm:end-4 sm:bottom-4 sm:h-[min(36rem,calc(100dvh-2rem))] sm:max-h-[calc(100%-2rem)] sm:w-96 sm:rounded-2xl sm:border sm:shadow-xl",
            className
          )}
        >
          <div className="flex items-center gap-1 border-b py-1 ps-4 pe-1">
            <h2 id={`${id}-title`} className="m-0 min-w-0 flex-1 truncate text-base font-semibold text-foreground">
              {t.title}
            </h2>
            <Button
              type="button"
              variant="ghost"
              className="size-11"
              aria-label={t.newChat}
              disabled={!chat.messages.length}
              onClick={() => {
                chat.reset()
                setSaid("")
                pinnedRef.current = true
                input.current?.focus()
              }}
            >
              <SquarePen aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="size-11"
              aria-label={t.close}
              onClick={() => setOpen(false)}
            >
              <X aria-hidden />
            </Button>
          </div>

          <MessageList
            messages={chat.messages}
            busy={chat.busy}
            t={t}
            pinnedRef={pinnedRef}
            onRetry={() => {
              pinnedRef.current = true
              setSaid("")
              chat.retry()
              input.current?.focus()
            }}
            empty={
              <div className="flex flex-col gap-4 py-6">
                <div className="text-center text-lg font-semibold">{t.welcome}</div>
                {!!suggestions.length && (
                  <div role="group" aria-label={t.suggestions} className="flex flex-col gap-2">
                    {suggestions.map((text, i) => (
                      <Button
                        key={i}
                        type="button"
                        variant="outline"
                        className="h-auto min-h-11 justify-start px-3 py-2 text-start text-wrap"
                        onClick={() => {
                          ask(text)
                          input.current?.focus()
                        }}
                      >
                        {text}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            }
          />

          <form
            className="flex items-end gap-2 border-t p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
            onSubmit={(event) => {
              event.preventDefault()
              send()
            }}
          >
            <Textarea
              ref={input}
              value={draft}
              rows={1}
              dir="auto"
              readOnly={!ready}
              maxLength={maxLength}
              enterKeyHint="send"
              aria-label={t.placeholder}
              placeholder={t.placeholder}
              className="max-h-32 min-h-11 flex-1 resize-none py-2.5 text-base"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey) return
                if (event.nativeEvent.isComposing || event.keyCode === 229) return
                event.preventDefault()
                send()
              }}
            />
            {/* Two buttons, so a double click on Send cannot land on Stop's action. */}
            {chat.busy ? (
              <Button
                key="stop"
                type="button"
                variant="outline"
                className="size-11 rounded-full"
                aria-label={t.stop}
                onClick={(event) => {
                  if (event.detail > 1) return
                  chat.stop()
                  input.current?.focus()
                }}
              >
                <Square className="fill-current" aria-hidden />
              </Button>
            ) : (
              <Button
                key="send"
                type="submit"
                className="size-11 rounded-full"
                aria-label={t.send}
                disabled={!draft.trim()}
              >
                <ArrowUp aria-hidden />
              </Button>
            )}
          </form>
        </div>
      )}
    </div>
  )
}
