export type Comment = {
  id: string
  authorId: string
  authorName: string
  /** Plain text. */
  text: string
  /** ISO instant. */
  createdAt: string
  /** Set on a reply. Replies go one level deep. */
  parentId?: string
}

export type Post = Omit<Comment, "parentId"> & {
  topicId?: string
  images?: { url: string; alt?: string }[]
  pinned?: boolean
  reactions: number
  reacted?: boolean
  comments: Comment[]
  /** What this viewer may do to this post as a moderator. */
  can?: { pin?: boolean; remove?: boolean }
}

export type Topic = { id: string; label: string }

export type ReportReason = "spam" | "abuse" | "off-topic" | "other"

export type Report = {
  postId: string
  commentId?: string
  reason: ReportReason
  note?: string
}

export type NewPost = {
  /** Same on a retry of the same content. Use it to create once. */
  key: string
  text: string
  topicId?: string
  images: string[]
}

export type NewComment = { key: string; postId: string; parentId?: string; text: string }

export type Failure = { ok: false; error?: string }
export type Result = { ok: true } | Failure

export type FeedActions = {
  load: (request: {
    topicId?: string
    cursor?: string
  }) => Promise<{ ok: true; posts: Post[]; nextCursor?: string } | Failure>
  createPost?: (post: NewPost) => Promise<{ ok: true; post: Post } | Failure>
  editPost?: (postId: string, text: string) => Promise<Result>
  deletePost?: (postId: string) => Promise<Result>
  addComment?: (comment: NewComment) => Promise<{ ok: true; comment: Comment } | Failure>
  editComment?: (postId: string, commentId: string, text: string) => Promise<Result>
  deleteComment?: (postId: string, commentId: string) => Promise<Result>
  /** Answer with the server's own count. */
  react?: (
    postId: string,
    on: boolean
  ) => Promise<{ ok: true; reactions: number; reacted: boolean } | Failure>
  report?: (report: Report) => Promise<Result>
  moderate?: (postId: string, action: "pin" | "unpin" | "remove") => Promise<Result>
  uploadImage?: (file: File) => Promise<{ ok: true; url: string } | Failure>
}
