import type { SignatureVerification } from '../types/signature.types'

export const verifiedSignature: SignatureVerification = {
  state: 'verified',
  key_fingerprint: 'SHA256:4mQx9r2vT0bQjL8yKc1eZ7pWn3sHdA6uGfV5oXiRtYk',
  signer: 'alice',
}

export const unknownKeySignature: SignatureVerification = {
  state: 'unverified',
  reason: 'unknown_key',
  key_fingerprint: 'SHA256:Zt8bN1qWc5yHe2LrK7mPa0sXdV4oGfJ6uIiT3nBvQwE',
}

export const badSignature: SignatureVerification = { state: 'unverified', reason: 'bad_signature' }

export const unsignedSignature: SignatureVerification = { state: 'unsigned' }
