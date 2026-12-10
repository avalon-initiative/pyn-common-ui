import { baseName } from './blob.state'

export const POLICY_FILE = '.pyn/pyn.toml'

export const defaultCommitMessage = (path: string) => `Update ${baseName(path)}`

/** The first free `<user>-patch-<n>`. */
export function suggestedBranch(user: string | undefined, branches: string[]): string {
  const stem = `${user || 'edit'}-patch-`
  let n = 1
  while (branches.includes(`${stem}${n}`)) n++
  return `${stem}${n}`
}
