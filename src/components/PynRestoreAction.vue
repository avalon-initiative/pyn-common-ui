<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import styles from '../styles/PynRestoreAction.module.scss'
import { lockState } from '../utils/lease'
import type { LockInfo, Mode } from '../types/lock.types'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  path: string
  /** The path's mode; an exclusive path has its lock taken first. */
  mode?: Mode | 'mixed' | null
  lock?: LockInfo | null
  me?: string
  now?: Date
  /** Names the version, such as a short commit hash or `r3`. */
  version?: string
  /** A restore is running; while it runs the dialog stays open and every button is off. */
  busy?: boolean
  /** Why the last restore failed, shown in the dialog. */
  error?: string
}>()
const emit = defineEmits<{ restore: [] }>()

const open = ref(false)
const state = computed(() =>
  props.mode === 'exclusive'
    ? lockState(props.lock, props.me, props.now ?? new Date())
    : 'available',
)
const holder = computed(() =>
  byAgent.value ? `Your agent ${props.lock!.agent}` : props.lock?.owner || 'someone else',
)
// A lock of the viewer's own agent is not the viewer's: it must be released first.
const byAgent = computed(() => state.value === 'mine' && !!props.lock?.agent)
const blocked = computed(
  () => state.value === 'locked' || state.value === 'expiring' || byAgent.value,
)
const target = computed(() => (props.version ? `${props.path} at ${props.version}` : props.path))

watch(
  () => props.busy,
  (busy, was) => {
    if (was && !busy && !props.error) open.value = false
  },
)
</script>

<template>
  <button
    v-bind="$attrs"
    type="button"
    :disabled="busy"
    :aria-label="`Restore this version of ${path}`"
    data-restore
    @click="open = true"
  >
    Restore this version
  </button>
  <PynConfirmDialog
    :open="open"
    title="Restore this version?"
    confirm-label="Restore this version"
    :confirm-disabled="blocked"
    :busy="busy"
    :error="error"
    @confirm="emit('restore')"
    @close="open = false"
  >
    <p :class="styles.text">
      This restores <code>{{ target }}</code>. The current version stays in the history and the
      restored one becomes the newest.
    </p>
    <p v-if="blocked" :class="styles.warning" role="note" data-restore-blocked>
      {{ holder }} holds the lock on this file, so it cannot be restored until it is released.
    </p>
    <p v-else-if="mode === 'exclusive'" :class="styles.text" data-restore-lock>
      {{
        state === 'mine'
          ? 'You hold its lock. It is released after the restore.'
          : 'This file is exclusive: its lock is taken for the restore and released after it.'
      }}
    </p>
  </PynConfirmDialog>
</template>
