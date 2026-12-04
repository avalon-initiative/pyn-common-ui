/** One of the caller's web sessions, as `GET /v1/me/sessions` returns it. */
export interface WebSession {
  id: string
  created_at: string
  last_used_at: string
  expires_at: string
  current: boolean
}

export interface EndSessionRequest {
  id: string
  /** Ending it signs this browser out. */
  current: boolean
}
