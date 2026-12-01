/** A pending CLI device sign-in request, as the approval page shows it. */
export interface DeviceRequest {
  /** The code the terminal shows, `XXXX-XXXX`. */
  user_code: string
  /** The client that asked, such as `pyn CLI 0.3.1`. */
  client: string
  /** Hostname the device reported; not verified by the server. */
  hostname?: string | null
  /** IP address the request came from. */
  ip: string
  /** The viewer's own IP address; a different `ip` adds a warning. */
  viewer_ip?: string | null
  created_at?: string
  expires_at: string
}

/** How a device request ended. */
export type DeviceApprovalResult = 'approved' | 'denied' | 'expired'
