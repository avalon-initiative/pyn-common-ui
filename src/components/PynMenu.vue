<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onUpdated, ref, watch } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynMenu.module.scss'
import type { MenuItem } from '../types/shell.types'

const props = defineProps<{
  label: string
  items: MenuItem[]
  align?: 'start' | 'end'
  /** Positions the panel against the viewport so a scrolling ancestor cannot clip it. */
  fixed?: boolean
  /** Checked items toggle independently (`menuitemcheckbox`) and the menu stays open on a pick. */
  multi?: boolean
  disabled?: boolean
  /** The panel is a dialog, so the `header` slot can hold a text field above the menu items. */
  dialog?: boolean
}>()
const emit = defineEmits<{ select: [id: string]; toggle: [open: boolean] }>()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const fixedAt = ref<{ top: string; left: string; maxWidth: string } | null>(null)
const hasItems = computed(() => props.items.some((i) => !i.note && !i.heading && !i.separator))
const field = () => panel.value?.querySelector<HTMLInputElement>('input')

const entries = () =>
  Array.from(root.value?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])
const focusAt = (i: number) => {
  const all = entries()
  all[(i + all.length) % all.length]?.focus()
}
const EDGE = 8
async function show(last = false) {
  const box = trigger.value?.getBoundingClientRect()
  fixedAt.value =
    props.fixed && box
      ? {
          top: `${box.bottom + 4}px`,
          left: `${EDGE}px`,
          maxWidth: `${Math.max(window.innerWidth - 2 * EDGE, 160)}px`,
        }
      : null
  open.value = true
  await nextTick()
  if (props.fixed && box) place(box)
  const input = props.dialog ? field() : null
  waiting = !input && !entries().length
  if (input) input.focus()
  else if (waiting) trigger.value?.focus()
  else focusAt(last ? -1 : 0)
}
/** Open with nothing to focus yet, such as options still loading. */
let waiting = false
function arrived() {
  if (!waiting || !open.value) return
  const target = (props.dialog ? field() : null) ?? entries()[0]
  if (!target) return
  waiting = false
  if (document.activeElement === trigger.value) target.focus()
}
/** Aligns the panel to its trigger, then flips or clamps it inside the viewport. */
function place(box: DOMRect) {
  const rect = panel.value?.getBoundingClientRect()
  if (!rect || !fixedAt.value) return
  const left = props.align === 'start' ? box.left : box.right - rect.width
  const top =
    box.bottom + 4 + rect.height > window.innerHeight - EDGE
      ? box.top - 4 - rect.height
      : box.bottom + 4
  const at = {
    left: `${Math.max(EDGE, Math.min(left, window.innerWidth - rect.width - EDGE))}px`,
    top: `${Math.max(EDGE, top)}px`,
  }
  if (at.left === fixedAt.value.left && at.top === fixedAt.value.top) return
  fixedAt.value = { ...fixedAt.value, ...at }
}
// A dialog panel changes size while open (results, more pages).
onUpdated(() => {
  arrived()
  if (props.dialog && open.value && fixedAt.value && trigger.value)
    place(trigger.value.getBoundingClientRect())
})
const close = (refocus: boolean) => {
  open.value = false
  if (refocus) trigger.value?.focus()
}

const away = (e: Event) => {
  // The path is fixed at dispatch, so a control removed by its own click still counts as inside.
  if (root.value && !e.composedPath().includes(root.value)) open.value = false
}
function leave(e: FocusEvent) {
  const next = e.relatedTarget as Node | null
  if (props.dialog && open.value && next && !root.value?.contains(next)) close(false)
}
const escape = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && !e.defaultPrevented) close(true)
}
const stop = () => {
  document.removeEventListener('click', away)
  document.removeEventListener('keydown', escape)
}
watch(open, (o) => {
  emit('toggle', o)
  if (!o) return stop()
  document.addEventListener('click', away)
  document.addEventListener('keydown', escape)
})
onBeforeUnmount(stop)
watch(
  () => props.disabled,
  (d) => {
    if (d) open.value = false
  },
)

function onTriggerKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) {
    e.preventDefault()
    return close(true)
  }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  e.preventDefault()
  void show(e.key === 'ArrowUp')
}
// Arrows join the dialog's text field to the items; Tab is left to the browser.
function onDialogKey(e: KeyboardEvent) {
  const all = entries()
  const target = e.target as HTMLElement
  const at = all.indexOf(target)
  if (e.key === 'Escape') close(true)
  else if (target === field() && all.length && e.key === 'ArrowDown') focusAt(0)
  else if (target === field() && all.length && e.key === 'ArrowUp') focusAt(-1)
  else if (at < 0) return
  else if (e.key === 'ArrowUp' && at === 0 && field()) field()?.focus()
  else if (e.key === 'ArrowDown') focusAt(at + 1)
  else if (e.key === 'ArrowUp') focusAt(at - 1)
  else if (e.key === 'Home') focusAt(0)
  else if (e.key === 'End') focusAt(-1)
  else return
  e.preventDefault()
}
function onPanelKey(e: KeyboardEvent) {
  if (props.dialog) return onDialogKey(e)
  const at = entries().indexOf(document.activeElement as HTMLElement)
  const moves: Record<string, () => void> = {
    ArrowDown: () => focusAt(at + 1),
    ArrowUp: () => focusAt(at - 1),
    Home: () => focusAt(0),
    End: () => focusAt(-1),
    Escape: () => close(true),
    Tab: () => close(false),
  }
  const move = moves[e.key]
  if (!move) return
  if (e.key !== 'Tab') e.preventDefault()
  move()
}

function choose(id: string) {
  if (props.items.find((i) => i.id === id)?.disabled) return
  if (!props.multi) close(true)
  emit('select', id)
}
</script>

<template>
  <div ref="root" :class="styles.menu" @focusout="leave">
    <button
      ref="trigger"
      type="button"
      :class="styles.trigger"
      :aria-label="label"
      :aria-haspopup="dialog ? 'dialog' : 'menu'"
      :aria-expanded="open"
      :disabled="disabled"
      @click="open ? close(false) : show()"
      @keydown="onTriggerKey"
    >
      <slot />
    </button>
    <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus, vuejs-accessibility/no-static-element-interactions -- arrow keys move focus among the menu items, which hold focus -->
    <div
      v-if="open"
      ref="panel"
      :class="[
        styles.panel,
        align === 'start' && styles.start,
        fixedAt && styles.fixed,
        dialog && styles.dialog,
      ]"
      :style="fixedAt ?? undefined"
      :role="dialog ? 'dialog' : 'menu'"
      :aria-label="label"
      @keydown="onPanelKey"
    >
      <slot name="header" />
      <div
        :class="dialog ? styles.list : styles.items"
        :role="dialog && hasItems ? 'menu' : undefined"
        :aria-label="dialog && hasItems ? label : undefined"
      >
        <template v-for="item in items" :key="item.id">
          <hr v-if="item.separator" :class="styles.separator" />
          <p v-else-if="item.heading" :class="styles.heading" role="presentation">
            {{ item.label }}
          </p>
          <p v-else-if="item.note" :class="styles.note" role="presentation" data-note>
            {{ item.label }}
          </p>
          <a
            v-else-if="item.href"
            :href="item.href"
            :class="styles.item"
            role="menuitem"
            tabindex="-1"
            :aria-current="item.checked ? 'true' : undefined"
            @click="open = false"
            ><span :class="styles.check"
              ><PynAvatar
                v-if="item.avatar"
                :username="item.avatar.name"
                :src="item.avatar.src"
                size="xs"
              /><PynIcon v-else-if="item.icon" :name="item.icon" /><template v-else>{{
                item.checked ? '✓' : ''
              }}</template></span
            ><span
              v-if="item.color"
              :class="styles.dot"
              :style="{ backgroundColor: item.color }"
              aria-hidden="true"
            /><PynIcon v-if="item.mark" :name="item.mark" :class="styles.mark" />{{ item.label }}</a
          >
          <button
            v-else
            type="button"
            :class="styles.item"
            :role="
              item.checked === undefined ? 'menuitem' : multi ? 'menuitemcheckbox' : 'menuitemradio'
            "
            :aria-checked="item.checked"
            :aria-disabled="item.disabled || undefined"
            tabindex="-1"
            @click="choose(item.id)"
          >
            <span :class="styles.check"
              ><PynAvatar
                v-if="item.avatar"
                :username="item.avatar.name"
                :src="item.avatar.src"
                size="xs"
              /><PynIcon v-else-if="item.icon" :name="item.icon" /><template v-else>{{
                item.checked ? '✓' : ''
              }}</template></span
            ><span
              v-if="item.color"
              :class="styles.dot"
              :style="{ backgroundColor: item.color }"
              aria-hidden="true"
            /><PynIcon v-if="item.mark" :name="item.mark" :class="styles.mark" />{{ item.label }}
          </button>
        </template>
      </div>
      <div v-if="$slots.footer" :class="styles.footer"><slot name="footer" /></div>
    </div>
  </div>
</template>
