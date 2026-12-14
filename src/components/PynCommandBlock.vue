<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, onBeforeUnmount, ref } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynCommandBlock.module.scss'
import { copyText } from '../utils/copy'
import type { CommandLine } from '../types/command-block.types'

const props = defineProps<{
  /** One command per line, a `#` line being an uncopied comment; a `CommandLine` marks terminal output. */
  lines: (string | CommandLine)[]
  /** Accessible name of the block; the copy button reads "Copy <label>". */
  label: string
  /** Shows a `$` prompt before each command, as in a terminal; it is never copied. */
  prompt?: boolean
}>()
const emit = defineEmits<{ copy: [text: string] }>()

const copied = ref(false)
const failed = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

const isComment = (l: string) => l.trimStart().startsWith('#')
const commands = computed(() =>
  props.lines.flatMap((l) =>
    typeof l === 'string' ? (isComment(l) ? [] : [l]) : l.kind === 'prompt' ? [l.text] : [],
  ),
)

const KIND_CLASS = {
  prompt: [styles.command, styles.typed],
  output: undefined,
  error: styles.error,
  success: styles.success,
}
function lineClass(l: string | CommandLine) {
  if (typeof l !== 'string') return KIND_CLASS[l.kind]
  return isComment(l) ? styles.comment : l.trim() ? styles.command : undefined
}

async function copy() {
  const text = commands.value.join('\n')
  const ok = await copyText(text)
  failed.value = !ok
  copied.value = ok
  clearTimeout(timer)
  if (ok) {
    emit('copy', text)
    timer = setTimeout(() => (copied.value = false), 2000)
  }
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div :class="[styles.block, prompt && styles.prompt]" :data-prompt="prompt || undefined">
    <pre :class="styles.code" :aria-label="label" tabindex="0"><code><template
      v-for="(line, i) in lines"
      :key="i"
    ><span
        :class="lineClass(line)"
        :data-kind="typeof line === 'string' ? undefined : line.kind"
      >{{ typeof line === 'string' ? line : line.text }}</span
><template v-if="i < lines.length - 1">{{ '\n' }}</template></template></code></pre>
    <button
      type="button"
      :class="styles.copy"
      :aria-label="`Copy ${label}`"
      :title="copied ? 'Copied' : 'Copy'"
      @click="copy"
    >
      <PynIcon :name="copied ? 'check' : 'copy'" />
    </button>
    <span :class="styles.status" role="status">{{
      failed ? 'Could not copy' : copied ? 'Copied' : ''
    }}</span>
  </div>
</template>
