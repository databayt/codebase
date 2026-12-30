"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, Loader2, Mail, PenLine, RefreshCw, Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { Composer } from "./composer"
import { MAIL_INBOX_DICTIONARY, type MailInboxLang, type MailInboxStrings } from "./dictionary"
import {
  EMPTY_DRAFT,
  forwardDraft,
  parseRecipients,
  replyDraft,
  type MailDraft,
  type MailMessage,
} from "./mail"
import { MessageList } from "./message-list"
import { MessageReader } from "./message-reader"
import { useMailInbox, type UseMailInboxOptions } from "./use-mail-inbox"

export type MailInboxProps = UseMailInboxOptions & {
  /** The signed-in address: left out of "Reply all", and its mail shows recipients. */
  userAddress?: string
  /** IANA name for message dates. Defaults to the device's zone. */
  timeZone?: string
  /** Defaults to the `[lang]` route param, then English. */
  lang?: MailInboxLang
  strings?: Partial<MailInboxStrings>
  className?: string
}

/** Shown only while one pane fits. */
function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} onClick={onClick} className="@3xl:hidden">
      <ArrowLeft className="rtl:rotate-180" aria-hidden />
    </Button>
  )
}

type Compose = { draft: MailDraft; initial: MailDraft; key: number }

export function MailInbox({ userAddress, timeZone, lang, strings, className, ...options }: MailInboxProps) {
  const params = useParams<{ lang?: string }>()
  const locale = lang ?? (params?.lang === "ar" ? "ar" : "en")
  const dir = locale === "ar" ? "rtl" : "ltr"
  const t = { ...MAIL_INBOX_DICTIONARY[locale], ...strings }
  const mail = useMailInbox(options)

  const [compose, setCompose] = React.useState<Compose | null>(null)
  const [sending, setSending] = React.useState(false)
  const [sendError, setSendError] = React.useState<string | null>(null)
  // What the user wanted to do when an unsent draft got in the way.
  const [pending, setPending] = React.useState<{ run: () => void } | null>(null)
  const [notice, setNotice] = React.useState("")
  const [showFolders, setShowFolders] = React.useState(false)
  const [typed, setTyped] = React.useState("")
  const inFlight = React.useRef(false)
  const drafts = React.useRef(0)
  const root = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  const heading = React.useRef<HTMLDivElement>(null)
  // Where focus should land once the next screen is drawn.
  const focusNext = React.useRef<string | null>(null)

  const dirty = compose !== null && JSON.stringify(compose.draft) !== JSON.stringify(compose.initial)
  const reading = compose !== null || mail.openId !== null

  const { setQuery } = mail
  React.useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim()), 300)
    return () => clearTimeout(timer)
  }, [typed, setQuery])

  React.useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  React.useEffect(() => {
    const target = focusNext.current
    if (!target) return
    if (target === "message") {
      // Only where the list is off screen; beside it, the keyboard stays in the list.
      if (!heading.current) return
      focusNext.current = null
      if (!list.current?.offsetParent) heading.current.focus()
      return
    }
    focusNext.current = null
    const rows = [...(root.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])]
    const row = rows.find((el) => el.dataset.row === target) ?? rows[0]
    ;(row ?? list.current)?.focus()
  })

  /** Run `next` now, or after the user agrees to lose the draft. */
  function leaveDraft(next: () => void) {
    if (inFlight.current) return
    if (dirty) return setPending({ run: next })
    closeDraft()
    next()
  }

  function closeDraft() {
    setCompose(null)
    setPending(null)
    setSendError(null)
  }

  function startDraft(draft: MailDraft) {
    drafts.current += 1
    setNotice("")
    setSendError(null)
    setCompose({ draft, initial: draft, key: drafts.current })
  }

  function open(id: string) {
    leaveDraft(() => {
      setNotice("")
      focusNext.current = "message"
      mail.open(id)
    })
  }

  function back() {
    leaveDraft(() => {
      // Closing a reply returns to the message it answers.
      if (compose && mail.openId !== null) return
      focusNext.current = mail.openId ?? "first"
      mail.open(null)
    })
  }

  async function send() {
    if (!compose || inFlight.current || !options.sendMail) return
    const to = parseRecipients(compose.draft.to)
    const cc = parseRecipients(compose.draft.cc)
    const bad = to.bad[0] ?? cc.bad[0]
    if (bad) return setSendError(t.badRecipient.replace("{value}", bad))
    if (!to.good.length) return setSendError(t.needRecipient)
    const { subject, body, replyTo, forwardOf } = compose.draft
    inFlight.current = true
    setSending(true)
    setSendError(null)
    setPending(null)
    let failure: string | null = null
    try {
      const result = await options.sendMail({
        to: to.good,
        cc: cc.good,
        subject: subject.trim(),
        body,
        replyTo,
        forwardOf,
      })
      if (!result.ok) failure = result.error ?? t.sendFailed
    } catch {
      failure = t.sendFailed
    }
    inFlight.current = false
    setSending(false)
    if (failure) return setSendError(failure)
    closeDraft()
    setNotice(t.sent)
    focusNext.current = mail.openId ?? "first"
    mail.reload()
  }

  const date = (iso: string, long?: boolean) => {
    const at = Date.parse(iso)
    if (Number.isNaN(at)) return ""
    return new Intl.DateTimeFormat(`${locale}-u-ca-gregory`, {
      timeZone,
      ...(long ? { dateStyle: "medium", timeStyle: "short" } : { month: "short", day: "numeric" }),
    }).format(at)
  }

  const reply = (message: MailMessage, all: boolean) =>
    startDraft(
      replyDraft(message, {
        all,
        me: userAddress,
        heading: t.wrote
          .replace("{date}", date(message.date, true))
          .replace("{name}", message.from.name || message.from.email),
      })
    )
  const forward = (message: MailMessage) =>
    startDraft(
      forwardDraft(message, [
        t.forwarded,
        `${t.from}: ${message.from.name ?? ""} <${message.from.email}>`,
        `${t.date}: ${date(message.date, true)}`,
        `${t.subject}: ${message.subject}`,
        `${t.to}: ${message.to.map((a) => a.email).join(", ")}`,
      ])
    )

  const folder = mail.folders?.find((f) => f.id === mail.folderId)
  const alert = (error: string | true, fallback: string, retry: () => void) => (
    <div role="alert" className="flex flex-col items-center gap-2 p-4 text-center text-sm text-destructive">
      {error === true ? fallback : error}
      <Button type="button" variant="outline" size="sm" onClick={retry}>
        {t.retry}
      </Button>
    </div>
  )

  return (
    <div
      ref={root}
      dir={dir}
      data-slot="mail-inbox"
      role="group"
      aria-label={t.mail}
      className={cn("@container w-full text-start", className)}
    >
      <div className="flex h-[36rem] max-h-[100dvh] min-h-0 overflow-hidden rounded-xl border bg-card">
        <nav
          aria-label={t.folders}
          className={cn(
            "w-full shrink-0 flex-col gap-1 overflow-y-auto p-2 @3xl:flex @3xl:w-44 @3xl:border-e",
            showFolders && !reading ? "flex" : "hidden"
          )}
        >
          {options.sendMail && (
            <Button type="button" className="mb-2" onClick={() => leaveDraft(() => startDraft(EMPTY_DRAFT))}>
              <PenLine aria-hidden />
              {t.compose}
            </Button>
          )}
          {mail.foldersError && alert(mail.foldersError, t.foldersFailed, mail.reload)}
          {mail.folders?.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-current={f.id === mail.folderId ? "page" : undefined}
              onClick={() => {
                mail.selectFolder(f.id)
                setShowFolders(false)
                focusNext.current = "first"
              }}
              className={cn(
                "flex min-h-10 items-center gap-2 rounded-md px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                f.id === mail.folderId && "bg-muted font-medium"
              )}
            >
              <bdi className="me-auto truncate">{f.name}</bdi>
              {Boolean(f.unread) && (
                <span className="text-xs tabular-nums">
                  <span aria-hidden>{f.unread}</span>
                  <span className="sr-only">{t.unreadCount.replace("{n}", String(f.unread))}</span>
                </span>
              )}
            </button>
          ))}
        </nav>

        <div
          ref={list}
          tabIndex={-1}
          className={cn(
            "min-w-0 flex-1 flex-col outline-none @3xl:flex @3xl:w-72 @3xl:flex-none @3xl:border-e",
            showFolders || reading ? "hidden" : "flex"
          )}
        >
          <div className="flex items-center gap-1 border-b p-2">
            <BackButton label={t.back} onClick={() => setShowFolders(true)} />
            <div className="me-auto truncate px-1 font-semibold">
              <bdi>{folder?.name ?? t.mail}</bdi>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label={t.refresh} onClick={mail.reload}>
              <RefreshCw aria-hidden />
            </Button>
            {options.sendMail && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t.compose}
                className="@3xl:hidden"
                onClick={() => leaveDraft(() => startDraft(EMPTY_DRAFT))}
              >
                <PenLine aria-hidden />
              </Button>
            )}
          </div>
          <div role="search" className="relative border-b p-2">
            <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label={t.search}
              placeholder={t.search}
              dir="auto"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && mail.setQuery(typed.trim())}
              className="ps-8 pe-9"
            />
            {typed && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t.clearSearch}
                onClick={() => {
                  setTyped("")
                  mail.setQuery("")
                }}
                className="absolute end-3 top-1/2 -translate-y-1/2"
              >
                <X aria-hidden />
              </Button>
            )}
          </div>
          <div role="status" className="text-xs text-muted-foreground">
            {mail.listLoading ? (
              <div className="flex items-center justify-center gap-2 p-4">
                <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />
                {t.loading}
              </div>
            ) : notice ? (
              <div className="px-3 py-1.5">{notice}</div>
            ) : (
              !mail.listError &&
              !mail.messages.length && (
                <div className="p-6 text-center">{mail.query ? t.noMatches : t.empty}</div>
              )
            )}
          </div>
          {mail.listError && alert(mail.listError, t.listFailed, mail.reload)}
          <MessageList
            key={`${mail.folderId}|${mail.query}`}
            t={t}
            messages={mail.messages}
            openId={mail.openId}
            sent={(m) => Boolean(userAddress) && m.from.email.toLowerCase() === userAddress!.toLowerCase()}
            format={(iso) => date(iso)}
            more={mail.more}
            onOpen={open}
            onMore={() => void mail.loadMore()}
          />
        </div>

        <div className={cn("min-w-0 flex-1 flex-col @3xl:flex", reading ? "flex" : "hidden")}>
          {reading && (
            <div className={cn("flex items-center gap-1 border-b p-2", !compose && "@3xl:hidden")}>
              <BackButton label={t.back} onClick={back} />
              {compose && <div className="px-1 font-semibold">{t.newMessage}</div>}
            </div>
          )}
          {compose ? (
            <Composer
              key={compose.key}
              t={t}
              draft={compose.draft}
              busy={sending}
              error={sendError}
              asking={pending !== null}
              onChange={(draft) => setCompose({ ...compose, draft })}
              onSend={() => void send()}
              onCancel={back}
              onDiscard={() => {
                const next = pending?.run
                closeDraft()
                next?.()
              }}
              onKeep={() => setPending(null)}
            />
          ) : mail.openId === null ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <Mail className="size-8" aria-hidden />
              {t.pick}
            </div>
          ) : mail.messageError ? (
            alert(mail.messageError, t.messageFailed, () => mail.open(mail.openId))
          ) : !mail.message ? (
            <div role="status" className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
              {t.loading}
            </div>
          ) : (
            <MessageReader
              key={mail.message.id}
              t={t}
              message={mail.message}
              date={date(mail.message.date, true)}
              headingRef={heading}
              onReply={options.sendMail ? (all) => reply(mail.message!, all) : undefined}
              onForward={options.sendMail ? () => forward(mail.message!) : undefined}
            />
          )}
        </div>
      </div>
    </div>
  )
}
