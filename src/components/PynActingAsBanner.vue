<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import styles from '../styles/PynActingAsBanner.module.scss'
import {
  minutesLeft,
  reasonLabel,
  timeLeftStage,
  timeLeftText,
} from '../state/access-session.state'
import type { ActiveAccessSession } from '../types/access-session.types'

const props = defineProps<{
  /** The account being acted as. */
  user: string
  session: ActiveAccessSession
  busy?: boolean
  error?: string
  /** Fixes the clock; the banner counts down by itself without it. */
  now?: Date
}>()
const emit = defineEmits<{ end: []; expired: [] }>()

const tick = ref(Date.now())
const minutes = computed(() =>
  minutesLeft(props.session.expires_at, props.now?.getTime() ?? tick.value),
)
const stage = computed(() => timeLeftStage(minutes.value))
const left = computed(() => timeLeftText(minutes.value))

// Spoken only on arrival and at each stage, never per tick.
const announcement = ref('')
function announce() {
  announcement.value = `Acting as ${props.user}. ${left.value}.`
}

let timer: ReturnType<typeof setInterval> | undefined
onMounted(async () => {
  timer = setInterval(() => (tick.value = Date.now()), 1000)
  // The live region has to exist before its text changes.
  await nextTick()
  announce()
  if (stage.value === 'over') emit('expired')
})
onBeforeUnmount(() => clearInterval(timer))

watch([stage, () => props.session.id], () => {
  announce()
  if (stage.value === 'over') emit('expired')
})

function end() {
  if (!props.busy) emit('end')
}
</script>

<template>
  <div :class="styles.banner" role="region" aria-label="Access session" data-acting-banner>
    <div :class="styles.row">
      <p :class="styles.text">
        <span
          >Acting as <strong>{{ user }}</strong></span
        >
        <span
          >Reason: <strong>{{ reasonLabel(session.reason) }}</strong></span
        >
        <span :class="stage !== 'running' && styles.urgent" data-left>{{ left }}</span>
      </p>
      <button type="button" :class="styles.end" :aria-disabled="busy || undefined" @click="end">
        {{ busy ? 'Ending...' : 'End session' }}
      </button>
    </div>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <p :class="styles.announcement" role="status">{{ announcement }}</p>
  </div>
</template>
