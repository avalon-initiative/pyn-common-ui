import { translate } from './i18n.state'
import type { SetupForm } from '../types/auth.types'
import type { Translate } from '../types/i18n.types'

export const SETUP_STEPS = [
  'welcome',
  'token',
  'admin',
  'server',
  'registration',
  'review',
] as const
export type SetupStep = (typeof SETUP_STEPS)[number]

/** Whether the step's required fields are filled so the wizard may move on. */
export function stepComplete(step: SetupStep, form: SetupForm): boolean {
  if (step === 'token') return form.token.trim() !== ''
  if (step === 'admin') return form.username.trim() !== '' && form.password !== ''
  return true
}

export function registrationLabel(
  mode: SetupForm['registration'],
  t: Translate = translate,
): string {
  if (mode === 'invite') return t('setup.registration.invite')
  if (mode === 'closed') return t('setup.registration.closed')
  return t('setup.registration.open')
}
