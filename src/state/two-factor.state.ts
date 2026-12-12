export const GRACE_DAYS_MAX = 90
export const GRACE_DAYS_DEFAULT = 7

const NOTICE_TITLES: Record<string, string> = {
  two_factor_reset: 'Two-factor authentication was reset',
  passkey_clone_suspected: 'A passkey may have been copied',
  identity_linked: 'A sign-in provider was linked to your account',
}

/** A heading for a known notice kind; unknown kinds show their detail alone. */
export const noticeTitle = (kind: string): string | undefined => NOTICE_TITLES[kind]

/** A whole number of days within the range the server accepts. */
export function validGraceDays(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= GRACE_DAYS_MAX
}

const TRANSPORT_LABELS: Record<string, string> = {
  internal: 'Built into this device',
  usb: 'USB',
  nfc: 'NFC',
  ble: 'Bluetooth',
  hybrid: 'Hybrid (phone)',
  'smart-card': 'Smart card',
}

/** A readable name for a WebAuthn transport; unknown ones show as given. */
export const transportLabel = (transport: string): string =>
  TRANSPORT_LABELS[transport] ?? transport
