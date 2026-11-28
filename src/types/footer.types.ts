/** An outbound link to support the project, shown in the footer. */
export interface SupportLink {
  href: string
  /** Defaults to "Support pyn". */
  label?: string
}

/** A footer button that asks the host to open its support dialog. */
export interface SupportButton {
  /** Defaults to "Support pyn". */
  label?: string
}

/** One way to support the project, shown in `PynSupportDialog`. */
export interface SupportOption {
  label: string
  /** Only http(s) links are shown. */
  href: string
  qrSrc?: string
  qrAlt?: string
  /** Button background as `#rgb` or `#rrggbb`; the text colour follows it. */
  color?: string
  icon?: string
}
