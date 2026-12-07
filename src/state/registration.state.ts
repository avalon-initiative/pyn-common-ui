import type { RegistrationMode } from '../types/auth.types'

export const REGISTRATION_MODE_NAMES: Record<RegistrationMode, string> = {
  open: 'Open',
  invite: 'Invitation only',
  closed: 'Closed',
}

export const REGISTRATION_MODE_HELP: Record<RegistrationMode, string> = {
  open: 'Anyone can create an account.',
  invite: 'Only people with an invitation can create an account.',
  closed: 'Nobody can sign up; administrators add accounts.',
}
