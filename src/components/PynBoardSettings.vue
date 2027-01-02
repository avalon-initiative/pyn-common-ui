<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import PynDialog from './PynDialog.vue'
import PynLoading from './PynLoading.vue'
import PynSettingsToggle from './PynSettingsToggle.vue'
import styles from '../styles/PynBoardSettings.module.scss'
import { useT } from '../state/i18n.state'
import type { BoardSettings } from '../types/board.types'

const props = defineProps<{
  open: boolean
  /** The organization's; absent while they load. */
  settings?: BoardSettings
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ close: []; change: [change: Partial<BoardSettings>] }>()
const { t } = useT()

const root = ref<HTMLElement | null>(null)
const shown = ref<BoardSettings>()
let last: keyof BoardSettings | null = null
// A refused change goes back to what the app holds.
watch(
  () => [props.settings, props.error, props.busy, props.open] as const,
  async ([settings, , busy], previous) => {
    if (busy) return
    shown.value = settings && { ...settings }
    const key = last
    last = null
    // A browser drops the focus of a control that gets disabled.
    if (!key || !previous?.[2] || document.activeElement !== document.body) return
    await nextTick()
    root.value?.querySelector<HTMLElement>(`[data-setting="${key}"] input`)?.focus()
  },
  { immediate: true, deep: true },
)
function set(key: keyof BoardSettings, value: boolean) {
  if (props.busy || !shown.value) return
  last = key
  shown.value = { ...shown.value, [key]: value }
  emit('change', { [key]: value })
}
</script>

<template>
  <PynDialog :open="open" :title="t('boardSettings.title')" @close="emit('close')">
    <div ref="root" :class="styles.body">
      <p :class="styles.scope">{{ t('boardSettings.scope') }}</p>
      <div v-if="shown" :class="styles.rows">
        <PynSettingsToggle
          :model-value="shown.moveChangesState"
          :title="t('boardSettings.move.title')"
          :help="t('boardSettings.move.help')"
          :disabled="busy"
          data-setting="moveChangesState"
          @update:model-value="set('moveChangesState', !!$event)"
        />
        <PynSettingsToggle
          :model-value="shown.reopenRestoresStatus"
          :title="t('boardSettings.reopen.title')"
          :help="t('boardSettings.reopen.help')"
          :disabled="busy"
          data-setting="reopenRestoresStatus"
          @update:model-value="set('reopenRestoresStatus', !!$event)"
        />
      </div>
      <PynLoading v-else-if="!error" variant="block" />
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    </div>
    <template #footer>
      <button type="button" :class="styles.button" @click="emit('close')">
        {{ t('boardSettings.done') }}
      </button>
    </template>
  </PynDialog>
</template>
