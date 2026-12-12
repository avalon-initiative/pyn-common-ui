import type { Notice, Passkey, TotpEnrolment, TwoFactorStatus } from '../types/two-factor.types'

export const enrolment: TotpEnrolment = {
  id: 'f1',
  secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
  uri: 'otpauth://totp/Pyn:alice?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Pyn',
}

export const recoveryCodes = [
  '2mxp-q3vd-nr4p-wsh5-zuty-6lbm-f7qo',
  '3nre-p4sh-cz5t-yjl6-mfgq-7xer-i2ka',
  '4czu-t5jl-bm6g-qox7-ribk-2zcn-w3dh',
  '5bmf-g6ox-er7b-kaz2-nwsd-3uly-t4dj',
  '6eri-b7az-cn2s-dhu3-ytvd-4qom-p5xe',
  '7cnw-s2hu-ly3v-djq4-mpnx-5rga-k6fh',
  '2lyt-v3jq-om4n-xer5-akbf-6ijc-k7xp',
  '3omp-n4er-ga5b-fhi6-ckmx-7qav-d2re',
  '4gak-b5hi-jc6m-xpq7-vdnr-2pws-h3zu',
  '5jck-m6pq-av7n-rep2-shcz-3tyj-l4mf',
]

/** The earlier 10-character shape, still held by some accounts. */
export const shortRecoveryCodes = [
  '7wshc-2utyj',
  '2yjlb-3fgqo',
  '3qoxe-4ibka',
  '4kazc-5wsdh',
  '5dhul-6tvdj',
  '6djqo-7pnxe',
  '7xerg-2kbfh',
  '2fhij-3kmxp',
  '3xpqa-4dnre',
  '4repw-5hczu',
]

export const passkeys: Passkey[] = [
  {
    id: 'pk1',
    name: 'Laptop',
    created_at: '2026-10-08T09:00:00Z',
    last_used_at: '2026-10-09T14:30:00Z',
    transports: ['internal'],
    sign_count: 12,
    backup_eligible: true,
    backup_state: true,
  },
  {
    id: 'pk2',
    name: 'Security key',
    created_at: '2026-10-01T09:00:00Z',
    last_used_at: null,
    transports: ['usb', 'nfc'],
    sign_count: 0,
    backup_eligible: false,
    backup_state: false,
  },
]

export const status: TwoFactorStatus = {
  enabled: true,
  factors: [{ id: 'f1', kind: 'totp', label: 'Phone', created_at: '2026-10-08T09:00:00Z' }],
  passkeys,
  passkeys_available: true,
  recovery_codes_left: 8,
  required: null,
}

export const emptyStatus: TwoFactorStatus = {
  enabled: false,
  factors: [],
  passkeys: [],
  passkeys_available: true,
  recovery_codes_left: 0,
  required: null,
}

export const notices: Notice[] = [
  {
    id: 'n1',
    kind: 'two_factor_reset',
    detail: 'An administrator reset your second factors.',
    created_at: '2026-10-09T10:00:00Z',
  },
  {
    id: 'n2',
    kind: 'something_new',
    detail: 'The studio moved to a new address.',
    created_at: '2026-10-10T10:00:00Z',
  },
  {
    id: 'n3',
    kind: 'identity_linked',
    detail: 'An identity from https://id.example was linked to your account.',
    created_at: '2026-10-11T10:00:00Z',
  },
]
