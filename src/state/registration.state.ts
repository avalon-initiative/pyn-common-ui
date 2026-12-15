import { translate } from './i18n.state'
import type { RegistrationMode } from '../types/auth.types'
import type { Translate } from '../types/i18n.types'

export const REGISTRATION_MODES: RegistrationMode[] = ['open', 'invite', 'closed']

export function registrationModeName(mode: RegistrationMode, t: Translate = translate): string {
  if (mode === 'invite') return t('registrationMode.name.invite')
  if (mode === 'closed') return t('registrationMode.name.closed')
  return t('registrationMode.name.open')
}

export function registrationModeHelp(mode: RegistrationMode, t: Translate = translate): string {
  if (mode === 'invite') return t('registrationMode.help.invite')
  if (mode === 'closed') return t('registrationMode.help.closed')
  return t('registrationMode.help.open')
}
