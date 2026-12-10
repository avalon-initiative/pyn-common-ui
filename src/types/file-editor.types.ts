export type FileCommitTarget = 'direct' | 'branch'

/** Why the last commit or lock failed, by what the person can do about it. */
export interface FileEditProblem {
  kind: 'stale_base' | 'review_required' | 'invalid_rules' | 'error'
  /** The server's message; `stale_base` and `review_required` have their own text without it. */
  message?: string
}

/** What `PynFileEditor` asks the app to commit. */
export interface FileCommit {
  text: string
  /** First line of the commit message, defaulted when left empty. */
  message: string
  description: string
  /** The message and description as one commit message. */
  fullMessage: string
  target: FileCommitTarget
  /** The branch to create; only with `target` `branch`. */
  branch?: string
}
