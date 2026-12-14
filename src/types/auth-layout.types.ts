export interface AuthLayoutLink {
  label: string
  href: string
}

/** A built-in picture: `load` resolves to its SVG markup, which is put in the page inline. */
export interface AuthPictureInline {
  id: string
  load: () => Promise<string>
}

/** An added picture: the address of an image file, shown in an `img`, never as markup. */
export interface AuthPictureFile {
  id: string
  src: string
  /** Shown instead of `src` in the dark theme. */
  srcDark?: string
}

export type AuthPicture = AuthPictureInline | AuthPictureFile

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
