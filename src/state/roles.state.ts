import { PERMISSIONS } from './repo.state'
import type { RoleGrant } from '../types/repo.types'

/** Plain name and one-line description of each repository permission. */
export const PERMISSION_INFO: Record<string, { name: string; description: string }> = {
  read: { name: 'Read', description: 'See files, history and locks, and fetch any revision.' },
  lock: { name: 'Lock files', description: 'Lock and unlock exclusive files.' },
  checkin: {
    name: 'Check in',
    description: 'Upload and check in changes; create, rename and delete branches.',
  },
  restore: { name: 'Restore', description: 'Make an older revision the head again.' },
  force_unlock: {
    name: 'Force release',
    description: "Remove someone else's lock, with a reason.",
  },
  edit_policy: {
    name: 'Edit rules',
    description: 'Change which paths are shared or exclusive in pyn.toml.',
  },
  manage_users: {
    name: 'Manage people',
    description: 'Add members, assign roles and invite people.',
  },
  manage_roles: { name: 'Manage roles', description: 'Change what each role allows.' },
  view_audit: { name: 'View audit log', description: "Read the repository's audit log." },
}

/** Permissions the server never lets the admin role lose. */
export const ADMIN_KEEPS = ['manage_users', 'manage_roles']

export const isKeptPermission = (role: string, permission: string) =>
  role === 'admin' && ADMIN_KEEPS.includes(permission)

/** The known permissions in order, then any others the grants hold. */
export const permissionRows = (grants: RoleGrant[]): string[] => {
  const known: string[] = [...PERMISSIONS]
  const extra = grants.flatMap((g) => g.permissions).filter((p) => !known.includes(p))
  return [...known, ...new Set(extra)]
}

/** The roles whose draft differs from their grant, permissions in row order. */
export const changedGrants = (
  grants: RoleGrant[],
  draft: Record<string, string[]>,
): RoleGrant[] => {
  const rows = permissionRows(grants)
  return grants
    .filter((g) => {
      const now = draft[g.role] ?? []
      return now.length !== g.permissions.length || now.some((p) => !g.permissions.includes(p))
    })
    .map((g) => ({ role: g.role, permissions: rows.filter((p) => draft[g.role]?.includes(p)) }))
}
