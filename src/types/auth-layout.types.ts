export interface AuthLayoutLink {
  label: string
  href: string
}

/** One picture for the side of the page: `load` resolves to its SVG markup. */
export interface AuthPicture {
  id: string
  load: () => Promise<string>
}

export interface AuthLayoutTexts {
  /** The short line on the picture side. */
  line: string
  /** Names the project in the foot when the host has no name of its own. */
  project: string
  /** Credits the project in the foot beside a host's own name. */
  poweredBy: string
  /** The version in the foot; `{version}` is replaced. */
  version: string
  /** Names the list of links in the foot for screen readers. */
  linksLabel: string
}
