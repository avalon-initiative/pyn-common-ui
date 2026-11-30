/** Which profile fields others may see; mirrors the server's `ProfileVisibility`. A missing flag is visible. */
export interface ProfileVisibility {
  avatar?: boolean
  bio?: boolean
  company?: boolean
  display_name?: boolean
  links?: boolean
  location?: boolean
  starred?: boolean
}

/** The editable profile text; mirrors the server's `UpdateProfileRequest`. */
export interface ProfileValues {
  display_name?: string | null
  bio?: string | null
  location?: string | null
  company?: string | null
  links?: string[]
  visibility?: ProfileVisibility
}

/** One address an account holds; mirrors the server's `AccountEmail`. */
export interface AccountEmail {
  address: string
  verified: boolean
  primary: boolean
  added_at: string
  verified_at?: string | null
}

/** The email recorded on the account's commits; mirrors the server's `CommitEmail`. */
export interface CommitEmail {
  keep_private: boolean
  private_address: string
  /** The verified address commits carry instead; absent while the email is kept private. */
  chosen?: string | null
  /** The address commits carry now. */
  address: string
}

/** Mirrors the server's `SetCommitEmailRequest`; `address` is sent only with `keep_private` false. */
export interface CommitEmailChange {
  keep_private: boolean
  address?: string
}

export interface RenameForm {
  username: string
  /** Absent for an account with no password. */
  password?: string
}
