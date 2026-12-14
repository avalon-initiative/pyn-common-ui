<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLatestChange from './PynLatestChange.vue'
import PynLockBadge from './PynLockBadge.vue'
import PynModeChip from './PynModeChip.vue'
import PynRestoreAction from './PynRestoreAction.vue'
import PynTakeOverAction from './PynTakeOverAction.vue'
import styles from '../styles/PynFileBar.module.scss'
import { baseName, contentUrl, historyLink } from '../state/blob.state'
import { lockUsageText } from '../state/lock-limit.state'
import { copyText } from '../utils/copy'
import { lockState } from '../utils/lease'
import type { LockUsage } from '../types/lock.types'
import type { TreeEntry } from '../types/tree.types'

const props = defineProps<{
  entry: TreeEntry
  owner: string
  name: string
  me?: string
  now?: Date
  /** Branch the History and Raw links keep; omitted is the default branch. */
  branch?: string
  /** "9 lines · 188 B"; omitted hides it. */
  stats?: string
  /** Shows the Lock action on an unlocked exclusive file. */
  lockable?: boolean
  /** Shows the Release action on an exclusive file `me` holds the lock of. */
  releasable?: boolean
  /** Shows the Renew action on an exclusive file `me` holds the lock of. */
  renewable?: boolean
  /** The renewal is running: Renew is disabled and reads Renewing…. */
  renewing?: boolean
  /** Shows Take over on an exclusive file that one of the viewer's own agents holds. */
  takeable?: boolean
  /** Shows the pencil; disabled while someone else holds the lock or the lock limit is reached. */
  editable?: boolean
  /** Drops the box border so a parent can frame it. */
  embedded?: boolean
  /** Policy rule line shown beside the mode chip; the `note` slot overrides it. */
  note?: string
  /** The file's text; shows a Copy button that copies it. */
  text?: string
  /** The viewer's locks in this repository; at the limit, Lock is disabled with the reason. */
  lockLimit?: LockUsage
  /** Shows Restore this version; the app sets it for an older version the viewer may restore. */
  restorable?: boolean
  /** Names the version in view, such as a short commit hash. */
  version?: string
  /** A restore is running. */
  restoring?: boolean
  /** Why the last restore failed. */
  restoreError?: string
}>()

const emit = defineEmits<{
  lock: []
  release: []
  renew: []
  edit: []
  restore: []
  takeOver: []
  copy: [text: string]
}>()

const limitId = useId()
const atLimit = computed(
  () => !!props.lockLimit && props.lockLimit.held.length >= props.lockLimit.limit,
)
const canLock = computed(
  () => props.lockable && props.entry.mode === 'exclusive' && !props.entry.lock,
)
const isMine = computed(
  () =>
    props.entry.mode === 'exclusive' &&
    lockState(props.entry.lock, props.me, props.now ?? new Date()) === 'mine',
)
const canRelease = computed(() => props.releasable && isMine.value)
const canRenew = computed(() => props.renewable && isMine.value)
const agentLock = computed(() => (isMine.value ? props.entry.lock?.agent : null))
const canTakeOver = computed(() => props.takeable && !!agentLock.value)

const editId = useId()
const canEdit = computed(() => props.editable && !!props.entry.last_change)
const editBlocked = computed(() => {
  if (props.entry.mode !== 'exclusive') return ''
  const state = lockState(props.entry.lock, props.me, props.now ?? new Date())
  if (state === 'mine' && !props.entry.lock?.agent) return ''
  if (state !== 'available') {
    if (state === 'mine')
      return `Your agent ${props.entry.lock!.agent} holds the lock, so this file cannot be edited until it is released.`
    const holder = props.entry.lock?.owner ?? 'Someone else'
    return `${holder} holds the lock, so this file cannot be edited until it is released.`
  }
  return atLimit.value ? 'Editing takes the lock, and you are at your lock limit.' : ''
})

const copied = ref(false)
const failed = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  const ok = await copyText(props.text ?? '')
  failed.value = !ok
  copied.value = ok
  clearTimeout(timer)
  if (ok) {
    emit('copy', props.text ?? '')
    timer = setTimeout(() => (copied.value = false), 2000)
  }
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div :class="styles.bar" :data-embedded="embedded || undefined">
    <PynLatestChange
      v-if="entry.last_change"
      :change="entry.last_change"
      :now="now"
      :history-href="historyLink({ owner, name }, entry.path, branch)"
    />
    <div v-else :class="styles.none">No revision yet</div>
    <div :class="styles.toolbar">
      <span :class="styles.info">
        <PynModeChip :mode="entry.mode" />
        <PynLockBadge v-if="entry.mode === 'exclusive'" :lock="entry.lock" :me="me" :now="now" />
        <span v-if="note || $slots.note" :class="styles.note" data-note
          ><slot name="note">{{ note }}</slot></span
        >
        <span v-if="stats" :class="styles.stats">{{ stats }}</span>
      </span>
      <span :class="styles.actions">
        <a
          v-if="entry.last_change"
          :href="contentUrl({ owner, name }, entry.path, undefined, branch)"
          :class="styles.action"
          >Raw</a
        >
        <button
          v-if="text !== undefined"
          type="button"
          :class="[styles.action, styles.icon]"
          aria-label="Copy file contents"
          :title="copied ? 'Copied' : 'Copy file contents'"
          @click="copy"
        >
          <PynIcon :name="copied ? 'check' : 'copy'" />
        </button>
        <a
          v-if="entry.last_change"
          :href="contentUrl({ owner, name }, entry.path, undefined, branch)"
          :download="baseName(entry.path)"
          :class="[styles.action, styles.icon]"
          aria-label="Download"
          title="Download"
        >
          <PynIcon name="download" />
        </a>
        <button
          v-if="canEdit"
          type="button"
          :class="[styles.action, styles.icon]"
          aria-label="Edit file"
          :title="editBlocked || 'Edit file'"
          :disabled="!!editBlocked"
          :aria-describedby="editBlocked ? editId : undefined"
          data-edit
          @click="$emit('edit')"
        >
          <PynIcon name="edit" />
        </button>
        <PynRestoreAction
          v-if="restorable"
          :class="styles.action"
          :path="entry.path"
          :mode="entry.mode"
          :lock="entry.lock"
          :me="me"
          :now="now"
          :version="version"
          :busy="restoring"
          :error="restoreError"
          @restore="emit('restore')"
        />
        <button
          v-if="canLock"
          type="button"
          :class="styles.action"
          :disabled="atLimit"
          :aria-describedby="atLimit ? limitId : undefined"
          @click="$emit('lock')"
        >
          Lock
        </button>
        <button
          v-if="canRenew"
          type="button"
          :class="styles.action"
          :disabled="renewing"
          :aria-busy="renewing || undefined"
          data-renew
          @click="$emit('renew')"
        >
          {{ renewing ? 'Renewing…' : 'Renew' }}
        </button>
        <PynTakeOverAction
          v-if="canTakeOver"
          :class="styles.action"
          :path="entry.path"
          :agent="agentLock!"
          @take-over="emit('takeOver')"
        />
        <button v-if="canRelease" type="button" :class="styles.action" @click="$emit('release')">
          Release
        </button>
        <span :class="styles.hidden" role="status">{{
          failed ? 'Could not copy' : copied ? 'Copied' : ''
        }}</span>
      </span>
    </div>
    <p v-if="canEdit && editBlocked" :id="editId" :class="styles.limit" data-edit-blocked>
      {{ editBlocked }}
    </p>
    <p v-if="canLock && atLimit && lockLimit" :id="limitId" :class="styles.limit" data-lock-limit>
      {{
        lockUsageText(
          lockLimit.held.length,
          lockLimit.limit,
          '',
          lockLimit.held.some((h) => h.agent),
        )
      }}:
      <template v-if="lockLimit.held[0]"
        ><a v-if="lockLimit.held[0].href" :href="lockLimit.held[0].href" :class="styles.held">{{
          lockLimit.held[0].path
        }}</a
        ><span v-else :class="styles.heldPath">{{ lockLimit.held[0].path }}</span></template
      ><template v-if="lockLimit.held.length > 1"
        >, and
        <a v-if="lockLimit.locksHref" :href="lockLimit.locksHref" :class="styles.held"
          >{{ lockLimit.held.length - 1 }} more</a
        ><template v-else>{{ lockLimit.held.length - 1 }} more</template></template
      >. Release one to lock this file.
    </p>
  </div>
</template>
