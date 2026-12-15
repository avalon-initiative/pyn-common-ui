import type { AdminOwner } from '../types/owner-admin.types'
import type { Limits } from '../types/usage.types'

const GB = 1024 ** 3

export const ownerDefaults: Limits = {
  repositories: 50,
  members: null,
  storage_bytes: 10 * GB,
  owned_orgs: 3,
}

export const orgOwner: AdminOwner = {
  owner: 'acme',
  limits: {
    owner_id: 'org-acme',
    kind: 'org',
    effective: { repositories: 200, members: 25, storage_bytes: 10 * GB },
    own: { repositories: 200, members: 25, storage_bytes: null },
  },
  freeze: {
    owner: 'acme',
    owner_id: 'org-acme',
    kind: 'org',
    frozen: false,
    frozen_at: null,
    reason: null,
  },
}

export const userOwner: AdminOwner = {
  owner: 'alice',
  limits: {
    owner_id: 'user-alice',
    kind: 'user',
    effective: ownerDefaults,
    own: { repositories: null, members: null, storage_bytes: null, owned_orgs: null },
  },
  freeze: { ...orgOwner.freeze, owner: 'alice', owner_id: 'user-alice', kind: 'user' },
}

export const frozenOwner: AdminOwner = {
  ...orgOwner,
  freeze: {
    ...orgOwner.freeze,
    frozen: true,
    frozen_at: '2026-12-10T09:30:00Z',
    reason: 'Unpaid invoice, contact billing before unfreezing.',
  },
}
