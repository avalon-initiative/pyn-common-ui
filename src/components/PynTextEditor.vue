<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId, watch } from 'vue'
import styles from '../styles/PynTextEditor.module.scss'
import { lineAtOffset, lineOfCaret, problemsByLine } from '../state/policy.state'
import { indentEdit, indentUnit } from '../state/text-editor.state'
import type { PolicyProblem } from '../types/policy.types'
import { firstBreak, keepLineEndings, toLf } from '../utils/line-endings'
import { highlightToml } from '../utils/toml-highlight'

const text = defineModel<string>('text', { required: true })
const props = defineProps<{
  /** Id of the textarea, for the host's `<label for>`. */
  id?: string
  /** Accessible name when no `<label>` points at the textarea. */
  label?: string
  highlight?: 'toml'
  /** 1-based lines to mark as invalid without a message. */
  problemLines?: number[]
  /** Problems to mark by line; each message shows on hover or caret focus. */
  problems?: PolicyProblem[]
  readonly?: boolean
  disabled?: boolean
  /** Tab indents; Escape then Tab, or Ctrl+M, gives the key back to focus. */
  tabIndents?: boolean
}>()
const emit = defineEmits<{ save: [] }>()
const auto = useId()
const id = computed(() => props.id ?? auto)

// A textarea reports "\n" only, so the file's own breaks are put back on edit.
let usual = '\n'
watch(text, (v) => (usual = firstBreak(v) ?? usual), { immediate: true })
const shown = computed({
  get: () => toLf(text.value),
  set: (v: string) => (text.value = keepLineEndings(text.value, v, usual)),
})

const lines = computed(() =>
  props.highlight === 'toml' ? highlightToml(shown.value) : shown.value.split('\n').map(() => []),
)
const messages = computed(() => problemsByLine(props.problems ?? []))
const invalid = computed(() => new Set([...(props.problemLines ?? []), ...messages.value.keys()]))
const hovered = ref(0)
const caretLine = ref(0)
const activeLine = computed(() =>
  [hovered.value, caretLine.value].find((n) => messages.value.has(n)),
)
const hovertip = computed(() => messages.value.get(hovered.value))
const offset = ref({ x: 0, y: 0 })

function onScroll(e: Event) {
  const el = e.target as HTMLTextAreaElement
  offset.value = { x: el.scrollLeft, y: el.scrollTop }
}

function onMove(e: MouseEvent) {
  const el = e.currentTarget as HTMLTextAreaElement
  const cs = getComputedStyle(el)
  const y = e.clientY - el.getBoundingClientRect().top
  hovered.value = lineAtOffset(
    y,
    el.scrollTop,
    parseFloat(cs.lineHeight),
    parseFloat(cs.paddingTop),
  )
}

function onCaret(e: Event) {
  const el = e.target as HTMLTextAreaElement
  caretLine.value = lineOfCaret(el.value, el.selectionStart)
}

const tabMoves = ref(false)
let escaped = false

function indent(el: HTMLTextAreaElement, outdent: boolean) {
  const edit = indentEdit(
    el.value,
    el.selectionStart,
    el.selectionEnd,
    indentUnit(el.value),
    outdent,
  )
  if (!edit) return
  el.setSelectionRange(edit.from, edit.to)
  // execCommand keeps the browser's undo stack.
  if (!document.execCommand?.('insertText', false, edit.insert)) {
    el.setRangeText(edit.insert)
    el.dispatchEvent(new Event('input'))
  }
  el.setSelectionRange(edit.start, edit.end)
}

function onKeydown(e: KeyboardEvent) {
  const mod = e.ctrlKey || e.metaKey
  const key = e.key.toLowerCase()
  if (mod && !e.altKey && key === 's') {
    e.preventDefault()
    emit('save')
    return
  }
  if (!props.tabIndents) return
  if (e.ctrlKey && !e.altKey && key === 'm') {
    e.preventDefault()
    tabMoves.value = !tabMoves.value
  } else if (e.key === 'Tab') {
    if (mod || e.altKey || tabMoves.value || escaped || props.readonly) {
      escaped = false
      return
    }
    e.preventDefault()
    indent(e.target as HTMLTextAreaElement, e.shiftKey)
  } else if (e.key === 'Escape') {
    escaped = true
  } else if (e.key !== 'Shift') {
    escaped = false
  }
}

function onBlur() {
  caretLine.value = 0
  escaped = false
}

const describedBy = computed(
  () =>
    [activeLine.value && `${id.value}-problem`, props.tabIndents && `${id.value}-keys`]
      .filter(Boolean)
      .join(' ') || undefined,
)
</script>

<template>
  <div :class="styles.wrap">
    <div :class="styles.frame">
      <div :class="styles.gutter" aria-hidden="true">
        <div :style="{ transform: `translateY(${-offset.y}px)` }">
          <div
            v-for="(_, n) in lines"
            :key="n"
            :class="styles.number"
            :data-invalid="invalid.has(n + 1) || undefined"
            :title="messages.get(n + 1)"
          >
            {{ n + 1 }}
          </div>
        </div>
      </div>
      <div :class="styles.code">
        <div
          v-if="highlight || invalid.size"
          :class="styles.mirror"
          aria-hidden="true"
          :style="{ transform: `translate(${-offset.x}px, ${-offset.y}px)` }"
        >
          <div
            v-for="(tokens, n) in lines"
            :key="n"
            :class="styles.line"
            :data-invalid="invalid.has(n + 1) || undefined"
          >
            <span v-for="(t, k) in tokens" :key="k" :data-token="t.kind">{{ t.text }}</span>
          </div>
        </div>
        <textarea
          :id="id"
          v-model="shown"
          :class="styles.area"
          :data-plain="highlight ? undefined : ''"
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
          wrap="off"
          :readonly="readonly"
          :disabled="disabled"
          :title="hovertip"
          :aria-label="label"
          :aria-describedby="describedBy"
          @mousemove="onMove"
          @mouseleave="hovered = 0"
          @keyup="onCaret"
          @click="onCaret"
          @focus="onCaret"
          @blur="onBlur"
          @scroll="onScroll"
          @keydown="onKeydown"
        />
      </div>
    </div>
    <p v-if="activeLine" :id="`${id}-problem`" :class="styles.problem" role="status">
      Line {{ activeLine }}: {{ messages.get(activeLine) }}
    </p>
    <p v-if="tabIndents && !readonly" :id="`${id}-keys`" :class="styles.keys" data-keys>
      {{
        tabMoves
          ? 'Tab moves focus. Press Ctrl+M to indent with Tab again.'
          : 'Tab indents. Press Escape then Tab to leave the editor, or Ctrl+M to switch.'
      }}
    </p>
  </div>
</template>
