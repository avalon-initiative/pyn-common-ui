<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { ref } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import styles from '../styles/PynTakeOverAction.module.scss'

defineOptions({ inheritAttrs: false })

defineProps<{
  path: string
  /** The viewer's own agent that holds the lock. */
  agent: string
  disabled?: boolean
}>()
const emit = defineEmits<{ takeOver: [] }>()

const open = ref(false)

function confirm() {
  open.value = false
  emit('takeOver')
}
</script>

<template>
  <button
    v-bind="$attrs"
    type="button"
    :disabled="disabled"
    :aria-label="`Take over ${path} from ${agent}`"
    data-take-over
    @click="open = true"
  >
    Take over
  </button>
  <PynConfirmDialog
    :open="open"
    title="Take over this lock?"
    confirm-label="Take over"
    @confirm="confirm"
    @close="open = false"
  >
    <p :class="styles.text">
      You take the lock on <code>{{ path }}</code> from your agent {{ agent }}. The agent can no
      longer publish that file.
    </p>
  </PynConfirmDialog>
</template>
