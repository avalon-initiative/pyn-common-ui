export type VerificationState = 'verified' | 'unverified' | 'unsigned'

export type UnverifiedReason =
  'unsupported_format' | 'bad_signature' | 'unknown_key' | 'email_mismatch'

/** Whether a commit's signature verifies against a key registered on the server. */
export interface SignatureVerification {
  state: VerificationState
  /** Why a signed commit is unverified. */
  reason?: UnverifiedReason | null
  /** The signing key's `SHA256:...` fingerprint. */
  key_fingerprint?: string | null
  /** The account the key is registered to; only when verified. */
  signer?: string | null
}
