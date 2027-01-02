<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import PynMarkdown from './PynMarkdown.vue'
import styles from '../styles/PynMarkdownEditor.module.scss'
import { useT } from '../state/i18n.state'
import { formatEdit, type MarkdownFormat } from '../state/markdown-editor.state'
import { fieldDescribedBy, showsCounter } from '../state/text-field.state'

const props = defineProps<{
  label: string
  hideLabel?: boolean
  required?: boolean
  placeholder?: string
  help?: string
  error?: string
  rows?: number
  maxlength?: number
  disabled?: boolean
  /** With `name`, the repository the preview resolves links in. */
  owner?: string
  name?: string
}>()
const value = defineModel<string>({ default: '' })
const emit = defineEmits<{ submit: [] }>()
const { t } = useT()

const id = useId()
const area = ref<HTMLTextAreaElement | null>(null)
const preview = ref(false)
const counted = computed(() => showsCounter(props.maxlength, undefined))
const over = computed(() => props.maxlength !== undefined && value.value.length > props.maxlength)
const describedBy = computed(() =>
  fieldDescribedBy(id, { help: props.help, error: props.error, counter: counted.value }),
)
// A text cleared from outside, as after posting, goes back to writing.
watch(value, (v) => {
  if (!v) preview.value = false
})
defineExpose({
  focus: async () => {
    preview.value = false
    await nextTick()
    area.value?.focus()
  },
})

const tools = computed(() => [
  { format: 'heading' as const, icon: 'heading', label: t('markdownEditor.heading') },
  { format: 'bold' as const, icon: 'bold', label: t('markdownEditor.bold') },
  { format: 'italic' as const, icon: 'italic', label: t('markdownEditor.italic') },
  { format: 'quote' as const, icon: 'quote', label: t('markdownEditor.quote') },
  { format: 'code' as const, icon: 'code', label: t('markdownEditor.code') },
  { format: 'link' as const, icon: 'link', label: t('markdownEditor.link') },
  { format: 'bulleted' as const, icon: 'list', label: t('markdownEditor.bulleted') },
  { format: 'numbered' as const, icon: 'list-ordered', label: t('markdownEditor.numbered') },
  { format: 'task' as const, icon: 'list-todo', label: t('markdownEditor.task') },
])

function apply(format: MarkdownFormat) {
  const el = area.value
  if (!el || props.disabled) return
  el.focus()
  const edit = formatEdit(format, el.value, el.selectionStart, el.selectionEnd)
  // insertText truncates at `maxlength`, which would drop the end of the selection.
  const length = el.value.length - (edit.to - edit.from) + edit.insert.length
  if (props.maxlength !== undefined && length > props.maxlength) return
  el.setSelectionRange(edit.from, edit.to)
  // execCommand keeps the browser's undo stack.
  const command = edit.insert ? 'insertText' : 'delete'
  if (!document.execCommand?.(command, false, edit.insert)) {
    el.setRangeText(edit.insert)
    el.dispatchEvent(new Event('input'))
  }
  el.setSelectionRange(edit.start, edit.end)
}

const SHORTCUTS: Record<string, MarkdownFormat> = { b: 'bold', i: 'italic', k: 'link' }
function onKeydown(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey)) return
  if (e.key === 'Enter') {
    e.preventDefault()
    emit('submit')
    return
  }
  if (e.altKey || e.shiftKey) return
  const format = SHORTCUTS[e.key.toLowerCase()]
  if (!format) return
  e.preventDefault()
  e.stopPropagation()
  apply(format)
}

// One tab stop for the toolbar; arrows move within it.
const current = ref(0)
const buttons = ref<HTMLButtonElement[]>([])
function onToolbarKey(e: KeyboardEvent) {
  const n = tools.value.length
  const to = { ArrowRight: current.value + 1, ArrowLeft: current.value - 1, Home: 0, End: n - 1 }[
    e.key
  ]
  if (to === undefined) return
  e.preventDefault()
  current.value = (to + n) % n
  buttons.value[current.value]?.focus()
}

const tabList = ref<HTMLElement | null>(null)
async function onTabKey(e: KeyboardEvent) {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
  e.preventDefault()
  preview.value = !preview.value
  await nextTick()
  tabList.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
}
</script>

<template>
  <div :class="styles.field" data-markdown-editor>
    <label :for="id" :class="[styles.label, hideLabel && styles.hidden]"
      >{{ label }}<span v-if="required" :class="styles.required" aria-hidden="true"> *</span></label
    >
    <div :class="[styles.editor, (error || over) && styles.invalid]">
      <div :class="styles.bar">
        <div
          ref="tabList"
          :class="styles.tabs"
          role="tablist"
          :aria-label="t('markdownEditor.tabs', { label })"
        >
          <button
            :id="`${id}-write-tab`"
            type="button"
            role="tab"
            :class="styles.tab"
            :aria-selected="!preview"
            :aria-controls="`${id}-write`"
            :tabindex="preview ? -1 : 0"
            data-write-tab
            @click="preview = false"
            @keydown="onTabKey"
          >
            {{ t('markdownEditor.write') }}
          </button>
          <button
            :id="`${id}-preview-tab`"
            type="button"
            role="tab"
            :class="styles.tab"
            :aria-selected="preview"
            :aria-controls="`${id}-preview`"
            :tabindex="preview ? 0 : -1"
            data-preview-tab
            @click="preview = true"
            @keydown="onTabKey"
          >
            {{ t('markdownEditor.preview') }}
          </button>
        </div>
        <div
          v-show="!preview"
          :class="styles.tools"
          role="toolbar"
          :aria-label="t('markdownEditor.toolbar', { label })"
          :aria-controls="id"
        >
          <button
            v-for="(tool, i) in tools"
            :key="tool.format"
            ref="buttons"
            type="button"
            :class="styles.tool"
            :aria-label="tool.label"
            :title="tool.label"
            :tabindex="i === current ? 0 : -1"
            :disabled="disabled"
            :data-format="tool.format"
            @click="((current = i), apply(tool.format))"
            @keydown="onToolbarKey"
          >
            <PynIcon :name="tool.icon" />
          </button>
        </div>
      </div>
      <div
        v-show="!preview"
        :id="`${id}-write`"
        role="tabpanel"
        :aria-labelledby="`${id}-write-tab`"
        :class="styles.pane"
      >
        <textarea
          :id="id"
          ref="area"
          v-model="value"
          :class="styles.input"
          :rows="rows ?? 8"
          :placeholder="placeholder"
          :maxlength="maxlength"
          :disabled="disabled"
          :required="required"
          :aria-invalid="!!error || over || undefined"
          :aria-describedby="describedBy"
          @keydown="onKeydown"
        />
      </div>
      <div
        v-if="preview"
        :id="`${id}-preview`"
        role="tabpanel"
        tabindex="0"
        :aria-labelledby="`${id}-preview-tab`"
        :class="styles.preview"
        data-preview
      >
        <PynMarkdown v-if="value.trim()" :source="value" :owner="owner" :name="name" />
        <p v-else :class="styles.help">{{ t('markdownEditor.nothing') }}</p>
      </div>
    </div>
    <div v-if="help || error || counted" :class="styles.foot">
      <div>
        <p v-if="error" :id="`${id}-error`" :class="styles.error" role="alert">{{ error }}</p>
        <p v-if="help" :id="`${id}-help`" :class="styles.help">{{ help }}</p>
      </div>
      <span
        v-if="counted"
        :id="`${id}-count`"
        :class="styles.counter"
        :data-over="over || undefined"
        data-counter
        >{{ value.length }} / {{ maxlength }}</span
      >
    </div>
  </div>
</template>
