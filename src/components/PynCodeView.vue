<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import styles from '../styles/PynCodeView.module.scss'
import { pinEnds, trackCopy } from '../state/code-copy.state'
import {
  CODE_VIEW_MAX_LINES,
  HIGHLIGHT_LIMIT,
  capLines,
  escapeHtml,
  highlightLines,
  splitLines,
  widestLine,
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
const CLIPS = /^(auto|scroll|hidden|clip|overlay)$/
const FALLBACK_ROW = 24

const shown = computed(() =>
  capLines(props.text, Math.min(props.maxLines || Infinity, CODE_VIEW_MAX_LINES)),
)
const source = computed(() => shown.value.text)
const rows = computed(() => splitLines(source.value))
const virtual = computed(() => rows.value.length > props.virtualAbove)
const total = computed(() => rows.value.length)
const columns = computed(() => (virtual.value ? widestLine(rows.value) : 0))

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

// The part of the window not cut off by a scrolling ancestor, in window coordinates.
function visibleBand(el: HTMLElement) {
  let top = 0
  let bottom = window.innerHeight
  for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
    if (!CLIPS.test(getComputedStyle(p).overflowY)) continue
    const r = p.getBoundingClientRect()
    top = Math.max(top, r.top)
    bottom = Math.min(bottom, r.bottom)
  }
  return { top, bottom }
}

const laidOut = (el: HTMLElement) => el.getClientRects().length > 0
let pendingReveal = 0

function update() {
  frame = 0
  const el = codeEl.value
  if (!el || !virtual.value || !laidOut(el)) return
  if (pendingReveal) {
    const line = pendingReveal
    pendingReveal = 0
    void reveal(line, true)
    return
  }
  pinEnds()
  const top = el.getBoundingClientRect().top
  const band = visibleBand(el)
  const h = rowHeight.value
  first.value = Math.max(0, Math.floor((band.top - top) / h) - OVERSCAN)
  last.value = Math.min(total.value, Math.ceil((band.bottom - top) / h) + OVERSCAN)
}
const queue = () => {
  if (!frame) frame = requestAnimationFrame(update)
}

const slice = computed(() => {
  const from = Math.min(first.value, Math.max(0, total.value - 1))
  const to = Math.max(from, Math.min(last.value, total.value))
  return { from, to }
})
// Rows a selection ends in stay in the page, set apart from the window, so scrolling cannot move or lose the end.
const pinned = shallowRef<number[]>([])
const visibleRows = computed(() => {
  const { from, to } = slice.value
  const hl = highlighted.value
  const row = (no: number, apart: boolean) => ({
    no,
    apart,
    html: hl ? hl[no - 1] : escapeHtml(rows.value[no - 1]),
  })
  const apart = [...new Set(pinned.value)]
    .filter((no) => no >= 1 && no <= total.value && (no <= from || no > to))
    .sort((a, b) => a - b)
  const out = apart.filter((no) => no <= from).map((no) => row(no, true))
  for (let no = from + 1; no <= to; no++) out.push(row(no, false))
  for (const no of apart) if (no > to) out.push(row(no, true))
  return out
})

// Brings a line into the page and, unless it is already on screen, scrolls to it.
async function reveal(line: number, force: boolean) {
  const el = codeEl.value
  if (!el || !virtual.value || line < 1 || line > total.value) return
  if (!laidOut(el)) {
    pendingReveal = line
    return
  }
  const h = rowHeight.value
  const rowTop = el.getBoundingClientRect().top + (line - 1) * h
  const band = visibleBand(el)
  if (!force && rowTop >= band.top && rowTop + h <= band.bottom) return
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

let untrack: (() => void) | undefined
let intersection: IntersectionObserver | undefined
let resize: ResizeObserver | undefined

onMounted(() => {
  measure()
  window.addEventListener('scroll', queue, { passive: true, capture: true })
  window.addEventListener('resize', queue, { passive: true })
  untrack = trackCopy({
    el: () => (virtual.value ? codeEl.value : undefined),
    lines: () => rows.value,
    pin: (lines) => {
      if (lines.join() !== pinned.value.join()) pinned.value = lines
    },
  })
  // A view mounted hidden, or in a container that resizes, finds its place once it has one.
  const el = codeEl.value
  if (el && typeof IntersectionObserver !== 'undefined') {
    intersection = new IntersectionObserver(queue)
    intersection.observe(el)
  }
  if (el && typeof ResizeObserver !== 'undefined') {
    resize = new ResizeObserver(queue)
    for (let p: HTMLElement | null = el; p; p = p.parentElement) resize.observe(p)
  }
  if (virtual.value) {
    update()
    if (props.range) void reveal(props.range.start, true)
  }
  scheduleHighlight()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', queue, { capture: true })
  window.removeEventListener('resize', queue)
  untrack?.()
  intersection?.disconnect()
  resize?.disconnect()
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
      data-code
      :style="{
        height: `${total * rowHeight}px`,
        paddingTop: `${slice.from * rowHeight}px`,
        '--pyn-code-cols': columns,
      }"
    ><span
      v-for="row in visibleRows"
      :id="`L${row.no}`"
      :key="row.no"
      role="listitem"
      :aria-posinset="row.no"
      :aria-setsize="total"
      :class="[styles.line, inRange(range, row.no) && styles.selected]"
      :style="row.apart ? { top: `${(row.no - 1) * rowHeight}px` } : undefined"
      :data-apart="row.apart || undefined"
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
    <p v-if="shown.capped" :class="styles.capped" data-capped>
      Showing the first {{ rows.length.toLocaleString('en-US') }} of
      {{ shown.total.toLocaleString('en-US') }} lines. Download the file to read the rest.
    </p>
  </div>
</template>
