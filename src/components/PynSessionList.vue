<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import styles from '../styles/PynSessionList.module.scss'
import { formatDateTime } from '../utils/datetime'
import type { EndSessionRequest, WebSession } from '../types/session.types'

const props = defineProps<{
  sessions: WebSession[]
  loading?: boolean
  busy?: boolean
  error?: string
  /** Shown inside the open confirmation. */
  dialogError?: string
}>()

const emit = defineEmits<{ end: [EndSessionRequest]; endAll: [] }>()

/** Id of the session awaiting confirmation; the app clears it once ended. */
const ending = defineModel<string | null>('ending', { default: null })
/** Sign out everywhere is awaiting confirmation. */
const endingAll = defineModel<boolean>('endingAll', { default: false })

const target = computed(() => props.sessions.find((s) => s.id === ending.value))
const heading = ref<HTMLElement>()
let confirmed: string | null = null

function confirmEnd() {
  if (!target.value) return
  confirmed = target.value.id
  emit('end', { id: target.value.id, current: target.value.current })
}

// A removed row takes its button with it, so focus moves to the heading.
watch(
  () => props.sessions,
  async (sessions) => {
    const gone = (id: string | null) => !!id && !sessions.some((s) => s.id === id)
    const removed = gone(confirmed) || gone(ending.value)
    if (gone(ending.value)) ending.value = null
    if (!removed) return
    confirmed = null
    await nextTick()
    await nextTick()
    const active = document.activeElement
    if (!active || active === document.body || active.closest('[role="dialog"]')) {
      heading.value?.focus()
    }
  },
)
</script>

<template>
  <section :class="styles.page" :aria-busy="loading || busy">
    <h2 ref="heading" :class="styles.heading" tabindex="-1">Sessions</h2>
    <p :class="styles.note">
      Where you are signed in on the web. A session ends on its expiry date, or sooner after 14 days
      without use. Changing your password or how you sign in ends your other sessions.
    </p>

    <ul v-if="sessions.length" :class="styles.list">
      <li v-for="s in sessions" :key="s.id" :class="styles.item">
        <div :class="styles.details">
          <div :class="styles.title">
            <strong>
              Signed in
              <time :datetime="s.created_at">{{ formatDateTime(s.created_at) }}</time>
            </strong>
            <span v-if="s.current" :class="styles.current">This session</span>
          </div>
          <div :class="styles.meta">
            Last used
            <time :datetime="s.last_used_at">{{ formatDateTime(s.last_used_at) }}</time>
            · Expires
            <time :datetime="s.expires_at">{{ formatDateTime(s.expires_at) }}</time>
          </div>
        </div>
        <button
          type="button"
          :class="styles.remove"
          :disabled="busy"
          :aria-label="
            s.current
              ? 'Sign out of this session'
              : `End session signed in ${formatDateTime(s.created_at)}`
          "
          @click="ending = s.id"
        >
          {{ s.current ? 'Sign out' : 'End session' }}
        </button>
      </li>
    </ul>
    <p v-else-if="loading" :class="styles.empty" role="status">Loading sessions…</p>
    <p v-else-if="!error" :class="styles.empty">No active sessions.</p>

    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button
      v-if="sessions.length"
      type="button"
      :class="styles.everywhere"
      :disabled="busy"
      @click="endingAll = true"
    >
      Sign out everywhere
    </button>

    <PynConfirmDialog
      :open="!!target"
      :title="target?.current ? 'Sign out of this session?' : 'End this session?'"
      :confirm-label="target?.current ? 'Sign out' : 'End session'"
      danger
      :busy="busy"
      :error="dialogError"
      @confirm="confirmEnd"
      @close="ending = null"
    >
      <p v-if="target?.current">This browser is signed out and you will need to sign in again.</p>
      <p v-else-if="target">
        The session signed in {{ formatDateTime(target.created_at) }} is signed out.
      </p>
    </PynConfirmDialog>
    <PynConfirmDialog
      :open="endingAll"
      title="Sign out everywhere?"
      confirm-label="Sign out everywhere"
      danger
      :busy="busy"
      :error="dialogError"
      @confirm="emit('endAll')"
      @close="endingAll = false"
    >
      <p>
        Every web session ends, this one included, and you will need to sign in again. Access
        tokens, SSH keys and command-line sign-ins keep working.
      </p>
    </PynConfirmDialog>
  </section>
</template>
