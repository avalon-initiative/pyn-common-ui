import type { AccountEmail, CommitEmail } from '../types/account.types'

export const accountEmails: AccountEmail[] = [
  {
    address: 'alice@example.com',
    verified: true,
    primary: true,
    added_at: '2026-01-04T10:00:00Z',
    verified_at: '2026-01-04T10:05:00Z',
  },
  {
    address: 'alice@work.example',
    verified: true,
    primary: false,
    added_at: '2026-03-12T09:00:00Z',
    verified_at: '2026-03-12T09:30:00Z',
  },
  {
    address: 'alice@new.example',
    verified: false,
    primary: false,
    added_at: '2026-11-10T08:00:00Z',
  },
]

export const privateCommitEmail: CommitEmail = {
  keep_private: true,
  private_address: '7f3a9c2e+alice@users.noreply.pyn.example.com',
  address: '7f3a9c2e+alice@users.noreply.pyn.example.com',
}

export const chosenCommitEmail: CommitEmail = {
  ...privateCommitEmail,
  keep_private: false,
  chosen: 'alice@work.example',
  address: 'alice@work.example',
}
