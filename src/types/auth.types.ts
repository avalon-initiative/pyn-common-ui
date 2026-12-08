/** What stops an account from signing in. */
export type BlockedStatus = 'pending_verification' | 'pending_approval' | 'account_disabled'

export type AccountStatus = 'pending_verification' | 'pending_approval' | 'active' | 'disabled'
export type RegistrationMode = 'open' | 'invite' | 'closed'
/** What open sign-up requires, as the server's `RegistrationInfo` names it. */
export interface SignUpProtections {
  email_verification: boolean
  approval: boolean
}
export type VerifyOutcome = 'verifying' | 'verified' | 'invalid'

/** The sign-in page's two forms. */
export type SignInView = 'sign-in' | 'register'

export interface SignInForm {
  username: string
  password: string
  /** Present only when the form offers the option. */
  remember?: boolean
  staySignedIn?: boolean
}

export interface RegisterForm extends Pick<SignInForm, 'username' | 'password'> {
  email?: string
  invite?: string
}

export interface ExternalProvider {
  name: string
  sign_in_url: string
}

export interface SshKey {
  id: string
  user: string
  title: string
  algorithm: string
  fingerprint: string
  created_at: string
  last_used_at?: string | null
}

export interface ExternalIdentity {
  id: string
  issuer: string
  subject: string
  email?: string | null
  created_at: string
  last_sign_in_at?: string | null
}

export interface SetupForm {
  token: string
  username: string
  password: string
  email: string
  server_name: string
  public_url: string
  registration: RegistrationMode
}

export interface SetupStatus {
  initialised: boolean
  public_url: string
  registration: RegistrationMode
  server_name?: string | null
}

/** What an account still owns, which must be moved or deleted before it can be deleted. */
export interface AccountDeleteBlockers {
  repos: string[]
  orgs: string[]
}
