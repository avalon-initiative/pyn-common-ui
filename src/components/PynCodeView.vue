<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import styles from '../styles/PynCodeView.module.scss'
import {
  HIGHLIGHT_LIMIT,
  capLines,
  escapeHtml,
  highlightLines,
  splitLines,
} from '../state/code.state'
import { useT } from '../state/i18n.state'
import { clickLine, inRange, lineHash } from '../state/lines.state'
import type { LineRange } from '../types/code.types'

const props = withDefaults(
  defineProps<{
    text: string
    language?: string | null
    /** Highlighted lines. */
    range?: LineRange | null
    /** Drops the box border so a parent can frame it. */
    embedded?: boolean
    /** Lines shown before the rest is cut off; omitted shows every line. */
    maxLines?: number
    /** Above this many lines only the lines near the viewport are in the page. */
    virtualAbove?: number
  }>(),
  { maxLines: undefined, virtualAbove: 5000 },
)
const emit = defineEmits<{ select: [range: LineRange] }>()

const { t, n } = useT()
const OVERSCAN = 60
const FALLBACK_ROW = 24

const shown = computed(() => (props.maxLines ? capLines(props.text, props.maxLines) : null))
const source = computed(() => shown.value?.text ?? props.text)
const rows = computed(() => splitLines(source.value))
const virtual = computed(() => rows.value.length > props.virtualAbove)
const total = computed(() => rows.value.length)

// Small files: every line, highlighted at once.
const lines = computed(() =>
  virtual.value ? [] : highlightLines(source.value, props.language ?? null),
)

// Large files: plain lines first, highlighted after the first paint.
const highlighted = shallowRef<string[] | null>(null)
const tooBig = computed(() => virtual.value && source.value.length > HIGHLIGHT_LIMIT)
let hlTimer: ReturnType<typeof setTimeout> | undefined
function scheduleHighlight() {
  clearTimeout(hlTimer)
  highlighted.value = null
  if (!virtual.value || !props.language || tooBig.value) return
  hlTimer = setTimeout(() => {
    const out = highlightLines(source.value, props.language ?? null)
    if (out.length === rows.value.length) highlighted.value = out
  }, 0)
}

const codeEl = ref<HTMLElement>()
const rowHeight = ref(FALLBACK_ROW)
const first = ref(0)
const last = ref(OVERSCAN * 2)
let frame = 0

function measure() {
  const el = codeEl.value
  if (!el) return
  const h = parseFloat(getComputedStyle(el).lineHeight)
  if (h > 0) rowHeight.value = h
}

function update() {
  frame = 0
  const el = codeEl.value
  if (!el || !virtual.value) return
  const top = el.getBoundingClientRect().top
  const h = rowHeight.value
  first.value = Math.max(0, Math.floor(-top / h) - OVERSCAN)
  last.value = Math.min(total.value, Math.ceil((window.innerHeight - top) / h) + OVERSCAN)
}
const queue = () => {
  if (!frame) frame = requestAnimationFrame(update)
}

const slice = computed(() => {
  const from = Math.min(first.value, Math.max(0, total.value - 1))
  const to = Math.max(from, Math.min(last.value, total.value))
  return { from, to }
})
const visibleRows = computed(() => {
  const { from, to } = slice.value
  const hl = highlighted.value
  const out: { no: number; html: string }[] = []
  for (let i = from; i < to; i++)
    out.push({ no: i + 1, html: hl ? hl[i] : escapeHtml(rows.value[i]) })
  return out
})

// Brings a line into the page and, unless it is already on screen, scrolls to it.
async function reveal(line: number, force: boolean) {
  const el = codeEl.value
  if (!el || !virtual.value || line < 1 || line > total.value) return
  const h = rowHeight.value
  const rowTop = el.getBoundingClientRect().top + (line - 1) * h
  if (!force && rowTop >= 0 && rowTop + h <= window.innerHeight) return
  first.value = Math.max(0, line - 1 - OVERSCAN * 2)
  last.value = Math.min(total.value, line + OVERSCAN * 2)
  await nextTick()
  document.getElementById(`L${line}`)?.scrollIntoView?.({ block: 'start' })
}

function pick(e: MouseEvent, line: number) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey) return
  e.preventDefault()
  emit('select', clickLine(props.range ?? null, line, e.shiftKey))
}

// With a marked range and nothing selected, copy sends the range from the source, not from the page.
function copy(e: ClipboardEvent) {
  const r = props.range
  if (!virtual.value || !r || !window.getSelection()?.isCollapsed || !e.clipboardData) return
  e.clipboardData.setData('text/plain', rows.value.slice(r.start - 1, r.end).join('\n'))
  e.preventDefault()
}

onMounted(() => {
  measure()
  window.addEventListener('scroll', queue, { passive: true, capture: true })
  window.addEventListener('resize', queue, { passive: true })
  if (virtual.value) {
    update()
    if (props.range) void reveal(props.range.start, true)
  }
  scheduleHighlight()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', queue, { capture: true })
  window.removeEventListener('resize', queue)
  clearTimeout(hlTimer)
  if (frame) cancelAnimationFrame(frame)
})
watch(
  () => [props.text, props.language, props.maxLines, props.virtualAbove],
  async () => {
    scheduleHighlight()
    await nextTick()
    measure()
    update()
  },
)
watch(
  () => props.range?.start,
  (start) => {
    if (start) void reveal(start, false)
  },
)

const label = computed(() =>
  virtual.value ? t('codeView.label', { count: n(total.value) }) : 'Code',
)
</script>

<template>
  <div
    :class="styles.code"
    :data-language="language ?? 'plain'"
    :data-embedded="embedded || undefined"
    :data-virtual="virtual || undefined"
    role="region"
    :aria-label="label"
    @copy="copy"
  >
    <pre v-if="virtual" :class="styles.pre"><code
      ref="codeEl"
      role="list"
      :class="styles.virtual"
      :style="{
        height: `${total * rowHeight}px`,
        paddingTop: `${slice.from * rowHeight}px`,
      }"
    ><span
      v-for="row in visibleRows"
      :id="`L${row.no}`"
      :key="row.no"
      role="listitem"
      :aria-posinset="row.no"
      :aria-setsize="total"
      :class="[styles.line, inRange(range, row.no) && styles.selected]"
    ><a
      :class="styles.num"
      :href="lineHash({ start: row.no, end: row.no })"
      :data-line="row.no"
      :aria-label="`Line ${row.no}`"
      @click="pick($event, row.no)"
    /><span v-html="row.html || ' '" /></span></code></pre>
    <pre v-else :class="styles.pre"><code ref="codeEl"><span
      v-for="(html, i) in lines"
      :id="`L${i + 1}`"
      :key="i"
      :class="[styles.line, inRange(range, i + 1) && styles.selected]"
    ><a
      :class="styles.num"
      :href="lineHash({ start: i + 1, end: i + 1 })"
      :data-line="i + 1"
      :aria-label="`Line ${i + 1}`"
      @click="pick($event, i + 1)"
    /><span v-html="html || ' '" /></span></code></pre>
    <p v-if="tooBig" :class="styles.capped" data-plain>{{ t('codeView.plain') }}</p>
    <p v-if="shown?.capped" :class="styles.capped" data-capped>
      Showing the first {{ rows.length.toLocaleString('en-US') }} of
      {{ shown.total.toLocaleString('en-US') }} lines. Download the file to read the rest.
    </p>
  </div>
</template>
