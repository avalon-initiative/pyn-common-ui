import type { LockLimitSource } from '../types/lock.types'
import type { RepoInfo } from '../types/repo.types'

/** Which of the policy file, the repository setting and the server default decided the limit. */
export const lockLimitSource = (
  repo: Pick<RepoInfo, 'max_locks_set_by_policy' | 'max_locks_per_user_setting'>,
): LockLimitSource =>
  repo.max_locks_set_by_policy
    ? 'policy'
    : repo.max_locks_per_user_setting != null
      ? 'setting'
      : 'default'

export const LOCK_LIMIT_SOURCES: Record<LockLimitSource, string> = {
  policy: 'set in pyn.toml',
  setting: 'repository setting',
  default: 'server default',
}

/** "You hold 1 of 5 locks in this repository"; an empty `where` ends after "locks", `withAgents` says "You and your agents hold". */
export const lockUsageText = (
  held: number,
  limit: number,
  where = 'in this repository',
  withAgents = false,
) =>
  `${withAgents ? 'You and your agents hold' : 'You hold'} ${held} of ${limit} locks${where ? ` ${where}` : ''}`
