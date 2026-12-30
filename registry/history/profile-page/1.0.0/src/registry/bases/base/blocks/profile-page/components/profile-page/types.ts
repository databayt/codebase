export type Visibility = "public" | "members" | "private"
/** Who is looking. The server decides this, never the person. */
export type Viewer = "owner" | "member" | "public"

export type Link = { id: string; label: string; url: string }
export type Entry = { id: string; title: string; place: string; period: string; text: string }
export type FileItem = { id: string; name: string; url: string }

/** `version` grows with every change the server records. */
type Base = { id: string; version: number }

export type Header = Base & {
  kind: "header"
  name: string
  headline: string
  photoUrl?: string
  links: Link[]
  linksVisibility: Visibility
}

type SectionBase = Base & { title: string; visibility: Visibility }
export type TextSection = SectionBase & { kind: "text"; text: string }
export type EntriesSection = SectionBase & { kind: "entries"; entries: Entry[] }
export type TagsSection = SectionBase & { kind: "tags"; tags: string[] }
export type FilesSection = SectionBase & { kind: "files"; files: FileItem[] }
export type Section = TextSection | EntriesSection | TagsSection | FilesSection

export type Part = Header | Section

export type Profile = { id: string; header: Header; sections: Section[] }

/** `part.version` is the version that was edited. */
export type SaveRequest = { profileId: string; part: Part }
export type SaveResult =
  | { ok: true; part: Part }
  /** It changed since that version. */
  | { ok: false; conflict: true; part: Part }
  | { ok: false; conflict?: false; error?: string }

export type UploadRequest = {
  profileId: string
  purpose: "photo" | "file"
  file: File
  idempotencyKey: string
  onProgress: (fraction: number) => void
  signal: AbortSignal
}
export type UploadResult = { ok: true; id: string; url: string } | { ok: false; error?: string }
