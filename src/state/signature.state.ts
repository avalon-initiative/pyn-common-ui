import type { UnverifiedReason } from '../types/signature.types'

const REASONS: Record<UnverifiedReason, string> = {
  unsupported_format: 'The signature is not an SSH signature this server can check.',
  bad_signature: 'The signature does not match this commit.',
  unknown_key: 'No account on this server has registered the signing key.',
  email_mismatch: "The key's account has not verified the committer's email address.",
}

export const unverifiedReason = (reason?: UnverifiedReason | null): string =>
  (reason && REASONS[reason]) || 'The signature could not be verified.'
