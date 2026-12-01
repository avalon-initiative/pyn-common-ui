import type { Commit } from '../types/commit.types'
import { aliceIdentity } from './person-data'
import { verifiedSignature } from './signature-data'

export const commitNow = new Date('2026-10-09T12:00:00Z')

const alice = { name: 'alice', email: 'alice@example.com', offset_minutes: 120 }

export const plainCommit: Commit = {
  id: '7b3e9a0c41d2f5e6a7b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4',
  parents: ['c05f2e8d17a94b3c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c'],
  author: alice,
  committer: alice,
  author_public: aliceIdentity,
  created_at: '2026-10-08T11:00:00Z',
  authored_at: '2026-10-08T11:00:00Z',
  message: 'Move the north wall of the courtyard\n\nThe gate no longer clips through it.',
  revisions: [],
}

export const mergeCommit: Commit = {
  ...plainCommit,
  id: '41a8d6e2b0c9f7e5d3c1b9a7f5e3d1c0b2a4968778695a4b3c2d1e0f9e8d7c6b',
  parents: [plainCommit.id, 'e9c7a5b3d1f0e2c4a6b8d0f2e4c6a8b0d2f4e6c8a0b2d4f6e8c0a2b4d6f8e0a2'],
  message: "Merge branch 'lighting' into main",
}

export const rootCommit: Commit = {
  ...plainCommit,
  id: 'e9c7a5b3d1f0e2c4a6b8d0f2e4c6a8b0d2f4e6c8a0b2d4f6e8c0a2b4d6f8e0a2',
  parents: [],
  message: 'Initial commit',
}

export const signedCommit: Commit = { ...plainCommit, verification: verifiedSignature }

export const longBodyCommit: Commit = {
  ...plainCommit,
  message: [
    'Rebalance the tutorial and add level two',
    '',
    'The first level ran long in playtests, so the second half moves into',
    'a new level two with its own checkpoint.',
    '',
    '- Split Tutorial.umap at the bridge',
    '- Move the lantern puzzle to Level2.umap',
    '- Keep the save slot layout unchanged so old saves still load',
    '',
    '    Indented lines stay as written: this is text, not Markdown.',
    '',
    'A very long line without breaks follows to show wrapping: ' +
      'Content/Maps/Tutorial/Sublevels/Lighting/Baked/LightmapDensity_Override_Settings_v2.uasset',
  ].join('\n'),
}

export const committerCommit: Commit = {
  ...plainCommit,
  committer: { name: 'bob', email: 'bob@example.com', offset_minutes: 0 },
  authored_at: '2026-10-06T09:00:00Z',
}
