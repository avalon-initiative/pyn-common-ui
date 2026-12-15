import type { BlockedStatus } from '../types/auth.types'
import { translate } from './i18n.state'
import type { Translate } from '../types/i18n.types'

export function accountNoticeTitle(status: BlockedStatus, t: Translate = translate): string {
  if (status === 'pending_approval') return t('accountNotice.title.pendingApproval')
  if (status === 'account_disabled') return t('accountNotice.title.accountDisabled')
  return t('accountNotice.title.pendingVerification')
}

export function accountNoticeText(status: BlockedStatus, t: Translate = translate): string {
  if (status === 'pending_approval') return t('accountNotice.text.pendingApproval')
  if (status === 'account_disabled') return t('accountNotice.text.accountDisabled')
  return t('accountNotice.text.pendingVerification')
}

export const VERIFICATION_GUIDANCE =
  'The email can take a few minutes. Check your spam folder. If it still does not arrive, ask a server administrator.'

/** Text for the `error` code the server puts on the sign-in page after a provider round trip. */
export function signInErrorMessage(code: string, t: Translate = translate): string {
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
