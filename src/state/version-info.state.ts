import { computed } from 'vue'
import { versionMismatch } from '../utils/version'

export interface VersionInfoProps {
  webVersion?: string
  serverVersion?: string
  webRevision?: string
  serverRevision?: string
}

/** The footers' mismatch flag and revision tooltip. */
export function useVersionInfo(props: VersionInfoProps) {
  const mismatch = computed(() =>
    versionMismatch(props.webVersion ?? '', props.serverVersion ?? ''),
  )
  const title = computed(
    () =>
      [
        props.webRevision && `web ${props.webRevision}`,
        props.serverRevision && `server ${props.serverRevision}`,
      ]
        .filter(Boolean)
        .join(' · ') || undefined,
  )
  return { mismatch, title }
}
