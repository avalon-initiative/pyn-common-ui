import type { BlockedStatus } from '../types/auth.types'
import type { Translate } from '../types/i18n.types'

export const NOTICE_TITLES: Record<BlockedStatus, string> = {
  pending_verification: 'Check your email',
  pending_approval: 'Waiting for approval',
  account_disabled: 'Account disabled',
}

export const NOTICE_TEXT: Record<BlockedStatus, string> = {
  pending_verification:
    'Follow the link in the verification email to activate the account. The link works once and expires after 24 hours.',
  pending_approval:
    'An administrator of this server must approve the account before it can sign in.',
  account_disabled:
    'An administrator disabled this account. Contact them to have it enabled again.',
}

export const VERIFICATION_GUIDANCE =
  'The email can take a few minutes. Check your spam folder. If it still does not arrive, ask a server administrator.'

export const NO_EMAIL_NOTE =
  'This server does not send a confirmation email: your account is active as soon as you sign up (or after approval).'

export const VERIFICATION_NOT_REQUIRED_TEXT = 'This account is not active yet.'

/** Text for the `error` code the server puts on the sign-in page after a provider round trip. */
export function signInErrorMessage(code: string, t: Translate): string {
  switch (code) {
    case 'external_sign_in_failed':
      return t('signIn.errors.externalSignInFailed')
    case 'external_account_not_linked':
      return t('signIn.errors.externalAccountNotLinked')
    case 'external_identity_taken':
      return t('signIn.errors.externalIdentityTaken')
    case 'external_provider_unavailable':
      return t('signIn.errors.externalProviderUnavailable')
    case 'account_disabled':
      return t('signIn.errors.accountDisabled')
    case 'approval_pending':
      return t('signIn.errors.approvalPending')
    case 'email_not_verified':
      return t('signIn.errors.emailNotVerified')
    case 'too_many_attempts':
      return t('signIn.errors.tooManyAttempts')
    default:
      return t('signIn.errors.unknown')
  }
}

/** The provider's start URL, asking to come back to `returnTo` (an app path). */
export function externalSignInUrl(signInUrl: string, returnTo = '/'): string {
  const join = signInUrl.includes('?') ? '&' : '?'
  return `${signInUrl}${join}return_to=${encodeURIComponent(returnTo)}`
}
