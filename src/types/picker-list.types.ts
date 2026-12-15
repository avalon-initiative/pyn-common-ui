export interface PickerOption {
  value: string
  label: string
  description?: string
  /** A small mark after the label, such as "Private". */
  tag?: string
  /** A caution under the label, such as a lower access level. */
  note?: string
}

/** A repository the picker offers; a plain `owner/name` string is the same without the marks. */
export interface RepoOption {
  name: string
  visibility?: 'public' | 'private'
  /** A caution shown with the repository, such as a lower access level. */
  note?: string
}
