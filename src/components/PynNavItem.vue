<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynNavItem.module.scss'
import { useT } from '../state/i18n.state'
import { flyoutPosition } from '../state/flyout.state'
import { hasBadge } from '../state/nav.state'
import type { FlyoutPosition } from '../state/flyout.state'
import type { NavItem } from '../state/shell.state'

// Attributes belong to the control, not the list item around it.
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  item: NavItem
  /** `id` of the open page, among the items and their children. */
  current?: string
  /** An icon-only rail item. */
  rail?: boolean
  /** `aria-current` of the item itself: a rail marks the section, not the page. */
  marks?: 'page' | 'true'
  /** Lists the children under the item instead of popping them out, for a drawer. */
  inline?: boolean
  /** A button that acts on select, for an item that is not a link. */
  button?: boolean
  /** Pops a rail item's name above it, without its pages: for a row of icons. */
  above?: boolean
  /** Shows a badge of 0 too. */
  zero?: boolean
}>()
const emit = defineEmits<{ select: [id: string, event: MouseEvent] }>()

const { t } = useT()
const panelId = useId()
const root = ref<HTMLElement>()
const panel = ref<HTMLElement>()
const at = ref<FlyoutPosition | null>(null)

const hasPages = computed(() => !!props.item.children?.length && !props.inline && !props.above)
// An icon pops out its name, above its pages if it has any.
const pops = computed(() => hasPages.value || !!props.rail)
const open = computed(() => !!at.value)
const counted = computed(() => hasBadge(props.item) || (!!props.zero && props.item.badge === 0))
const childCurrent = computed(() => !!props.item.children?.some((c) => c.id === props.current))
const ariaCurrent = computed(() => {
  if (props.item.id === props.current) return props.marks ?? 'page'
  return childCurrent.value ? 'true' : undefined
})

const link = () =>
  root.value?.querySelector<HTMLElement>(':scope > a, :scope > button, :scope > span')

// Focus opens it for the keyboard only; a click's focus does not.
let pressed = false
let held = false
// A finger cannot hover: the first tap opens the pages, the next one follows the link.
let tapOpens = false

// Released anywhere, or taken over by a scroll or drag.
function release() {
  pressed = false
  window.removeEventListener('pointerup', release)
  window.removeEventListener('pointercancel', release)
}
function onPointerDown(e: PointerEvent) {
  pressed = true
  tapOpens = e.pointerType === 'touch' && hasPages.value && !open.value
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
}

// Time to cross from the item to a panel row without the panel closing under the pointer.
const LEAVE_MS = 250
let leaving: ReturnType<typeof setTimeout> | undefined
let padding = 0

// Measured from the row, which keeps its place while the link is lifted out of it.
function place(panelHeight = 0) {
  const row = root.value
  if (!row) return
  const edge = row.closest('[data-flyout-edge]') ?? row
  const join = edge.getBoundingClientRect().right
  const box = row.getBoundingClientRect()
  const pos = flyoutPosition(box, join, padding, panelHeight, window.innerHeight)
  // The link stays put, and the name sits on top of it.
  at.value = props.above
    ? {
        ...pos,
        link: {},
        panel: { left: `${box.left}px`, bottom: `${window.innerHeight - box.top - 1}px` },
      }
    : pos
}
async function reposition() {
  place()
  await nextTick()
  // Its scroll height, as a first placement may have capped it; 2px of border.
  if (at.value && panel.value) place(panel.value.scrollHeight + 2)
}

async function show() {
  clearTimeout(leaving)
  const el = link()
  if (!pops.value || open.value || !el) return
  padding = parseFloat(getComputedStyle(el).paddingRight) || 0
  // Capture, so an enclosing drawer does not take this Escape.
  document.addEventListener('keydown', onEscape, true)
  document.addEventListener('pointerdown', onOutside, true)
  window.addEventListener('scroll', onScroll, true)
  window.addEventListener('resize', hide)
  await reposition()
}
function hide() {
  clearTimeout(leaving)
  at.value = null
  held = false
  document.removeEventListener('keydown', onEscape, true)
  document.removeEventListener('pointerdown', onOutside, true)
  window.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('resize', hide)
}
function onOutside(e: Event) {
  if (!root.value?.contains(e.target as Node)) hide()
}
onBeforeUnmount(() => {
  release()
  hide()
})

function close() {
  const inside = root.value?.contains(document.activeElement)
  hide()
  if (inside) link()?.focus()
}
function onEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  e.stopPropagation()
  close()
}
// Focusing an item can scroll it into view, so a keyboard panel follows rather than closes.
function onScroll(e: Event) {
  if (panel.value?.contains(e.target as Node)) return
  if (held) void reposition()
  else hide()
}
function onLeave() {
  if (!held && open.value) leaving = setTimeout(hide, hasPages.value ? LEAVE_MS : 0)
}
function onFocusIn(e: FocusEvent) {
  const from = e.relatedTarget as Node | null
  if (pressed || (from && root.value?.contains(from))) return
  held = true
  void show()
}
function onFocusOut(e: FocusEvent) {
  if (!root.value?.contains(e.relatedTarget as Node | null)) hide()
}
async function onKey(e: KeyboardEvent) {
  if (!hasPages.value) return
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    held = true
    await show()
    await nextTick()
    panel.value?.querySelector('a')?.focus()
  } else if (e.key === 'ArrowLeft' && open.value) {
    e.preventDefault()
    close()
  }
}
function onClick(event: MouseEvent) {
  if (tapOpens) {
    tapOpens = false
    event.preventDefault()
    event.stopPropagation()
    held = true
    void show()
  } else if (props.item.href || props.button) pick(props.item.id, event)
}
function pick(id: string, event: MouseEvent) {
  emit('select', id, event)
  hide()
}
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- hover, focus and arrow keys open the pages of the link inside -->
  <li
    ref="root"
    :class="styles.item"
    :style="at ? { height: `${at.height}px`, minWidth: `${at.width}px` } : undefined"
    @mouseenter="show"
    @mouseleave="onLeave"
    @pointerdown="onPointerDown"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @keydown="onKey"
  >
    <component
      :is="button ? 'button' : item.href ? 'a' : 'span'"
      v-bind="$attrs"
      :type="button ? 'button' : undefined"
      :href="item.href || undefined"
      :class="[
        rail ? styles.railLink : styles.link,
        item.later && styles.later,
        !item.href && !button && styles.inert,
        button && styles.button,
        open && !above && styles.grown,
      ]"
      :style="at?.link"
      :aria-current="ariaCurrent"
      :aria-expanded="hasPages ? open : undefined"
      :aria-controls="open && hasPages ? panelId : undefined"
      @click="onClick"
    >
      <PynIcon v-if="item.icon" :name="item.icon" :class="rail ? undefined : styles.icon" />
      <span v-else-if="rail" :class="styles.letters" aria-hidden="true" data-letters>{{
        item.label.slice(0, 2)
      }}</span>
      <span :class="rail ? styles.hidden : styles.label">{{ item.label }}</span>
      <template v-if="item.later">
        <span v-if="!rail" :class="styles.pill" aria-hidden="true" data-later>{{
          t('nav.later')
        }}</span>
        <span :class="styles.hidden">{{ t('nav.comingLater') }}</span>
      </template>
      <template v-else-if="counted">
        <span :class="rail ? styles.badge : styles.pill" aria-hidden="true" data-count>{{
          item.badge
        }}</span>
        <span :class="styles.hidden"
          >,
          {{
            item.badgeLabel ?? t('nav.count', { count: item.badge }, Number(item.badge) || 2)
          }}</span
        >
      </template>
      <template v-if="hasPages">
        <span v-if="!rail" :class="styles.arrow" aria-hidden="true" data-arrow />
        <span :class="styles.hidden">, {{ t('nav.hasMore') }}</span>
      </template>
    </component>
    <div
      v-if="at"
      :id="panelId"
      ref="panel"
      :class="[
        styles.panel,
        at.up && !above && styles.up,
        !hasPages && styles.tip,
        above && styles.over,
      ]"
      :style="{ ...at.panel, '--pyn-flyout-row': `${at.height - 2}px` }"
      :role="hasPages ? 'group' : undefined"
      :aria-label="hasPages ? item.label : undefined"
      :aria-hidden="hasPages ? undefined : 'true'"
      data-flyout
    >
      <p
        v-if="rail"
        :class="[styles.panelHead, hasPages && styles.ruled]"
        aria-hidden="true"
        data-flyout-head
      >
        {{ item.label }}
        <span v-if="item.later" :class="styles.pill">{{ t('nav.later') }}</span>
      </p>
      <ul v-if="hasPages" :class="styles.children">
        <li v-for="child in item.children" :key="child.id">
          <a
            :href="child.href"
            :class="styles.child"
            :aria-current="child.id === current ? 'page' : undefined"
            @click="pick(child.id, $event)"
            >{{ child.label }}</a
          >
        </li>
      </ul>
    </div>
    <ul v-if="inline && item.children?.length" :class="[styles.children, styles.inline]">
      <li v-for="child in item.children" :key="child.id">
        <a
          :href="child.href"
          :class="styles.child"
          :aria-current="child.id === current ? 'page' : undefined"
          @click="pick(child.id, $event)"
          >{{ child.label }}</a
        >
      </li>
    </ul>
  </li>
</template>
