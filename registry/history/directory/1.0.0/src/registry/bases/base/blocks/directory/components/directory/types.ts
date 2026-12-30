export type ContactPoint = { label: string; value: string }

export type DirectoryEntry = {
  id: string
  name: string
  /** One of your `kinds` ids, such as a person or a company. */
  kind: string
  phones: ContactPoint[]
  emails: ContactPoint[]
  organisation: string
  address: string
  tags: string[]
  note: string
}

export type DirectoryFields = Omit<DirectoryEntry, "id">

export type DirectoryKind = { id: string; label: string }

export type DirectorySaveRequest = {
  /** Missing when the record is new. */
  id?: string
  fields: DirectoryFields
  /** The same when the same new record is sent again: answer with the first one. */
  idempotencyKey: string
}

export type DirectorySaveResult = { ok: true; id: string } | { ok: false; error?: string }
export type DirectoryRemoveResult = { ok: true } | { ok: false; error?: string }
