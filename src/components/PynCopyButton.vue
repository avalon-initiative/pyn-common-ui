<script setup lang="ts">
import { ref, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynCopyButton.module.scss'
import { useT } from '../state/i18n.state'
import { copyText } from '../utils/copy'

defineOptions({ inheritAttrs: false })
const props = defineProps<{
  /** What goes to the clipboard. */
  text: string
  /** Visible label; reads "Copied" after a copy. Defaults to "Copy". */
  label?: string
  /** Accessible name, such as "Copy token"; it should start with the visible label. */
  name?: string
  /** Replaces the default text shown when the clipboard refuses. */
  failedMessage?: string
}>()
const emit = defineEmits<{ result: [ok: boolean] }>()
const { t } = useT()

const result = ref<'copied' | 'failed'>()
watch(
  () => props.text,
  () => (result.value = undefined),
)

async function copy() {
  const text = props.text
  // Emptied first, so a second copy is announced again.
  result.value = undefined
  const ok = await copyText(text)
  if (text !== props.text) return
  result.value = ok ? 'copied' : 'failed'
  emit('result', ok)
}
</script>

<template>
  <span :class="styles.copy">
    <button
      v-bind="$attrs"
      type="button"
      :class="styles.button"
      :aria-label="result === 'copied' ? undefined : name"
      @click="copy"
    >
      <PynIcon :name="result === 'copied' ? 'check' : 'copy'" />
      {{ result === 'copied' ? t('copyButton.copied') : (label ?? t('copyButton.copy')) }}
    </button>
    <span :class="result === 'failed' ? styles.error : styles.status" role="status">{{
      result === 'failed'
        ? (failedMessage ?? t('copyButton.failed'))
        : result === 'copied'
          ? t('copyButton.copied')
          : ''
    }}</span>
  </span>
</template>
