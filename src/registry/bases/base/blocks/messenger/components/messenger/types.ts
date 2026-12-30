export type Failure = { ok: false; error?: string }

/** A file that `upload` has already stored. */
export type Attachment = { id: string; name: string; url?: string; size?: number }

export type Message = {
  id: string
  conversationId: string
  senderId: string
  senderName?: string
  /** Plain text. */
  text: string
  /** ISO instant. */
  sentAt: string
  /** Echo the id the block sent, so the echo replaces the pending message. */
  clientId?: string
  /** Id of the message being answered. */
  replyTo?: string
  attachments?: Attachment[]
  deleted?: boolean
}

export type Conversation = {
  id: string
  title: string
  group?: boolean
  unread?: number
  /** The last message, as your server words it. */
  preview?: string
  lastAt?: string
  /** True while the server holds messages older than the ones passed in. */
  hasOlder?: boolean
}

export type OutgoingMessage = {
  /** Same on every retry. Use it to store the message once. */
  clientId: string
  conversationId: string
  text: string
  replyTo?: string
  attachments: Attachment[]
}

export type Result = { ok: true } | Failure
export type SendResult = { ok: true; message?: Message } | Failure
export type UploadResult = { ok: true; attachment: Attachment } | Failure
