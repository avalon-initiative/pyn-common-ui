<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'
import PynIcon from './PynIcon.vue'
import PynNavItem from './PynNavItem.vue'
import styles from '../styles/PynGlobalRail.module.scss'
import { useT } from '../state/i18n.state'
import { hasBadge } from '../state/nav.state'
import type { NavItem } from '../state/shell.state'
import type { NavGroup } from '../types/shell.types'

const props = defineProps<{
  /** Destinations across the server; each needs an `icon`. */
  items: NavItem[]
  /** `id` of the destination the page is under. */
  current?: string
  /** The sidebar is collapsed: its items fold in under a divider and an expand button shows. */
  collapsed?: boolean
  /** The contextual sidebar's groups, folded in when `collapsed`. */
  sections?: NavGroup[]
  /** `id` of the open page among `sections`. */
  sectionCurrent?: string
  /** Accessible name of the folded sidebar, such as the repository name. */
  sectionsLabel?: string
}>()
const emit = defineEmits<{ expand: []; select: [id: string, event: MouseEvent] }>()

const { t } = useT()
const cardId = useId()
const folded = computed(() =>
  props.collapsed
    ? (props.sections ?? []).flatMap((group) =>
        group.items
          .filter((item) => !item.later && item.href)
          .map((item) => ({ group, item, key: `${group.id}:${item.id}` })),
      )
    : [],
)

const open = ref<string | null>(null)
const at = ref<{ top: string; left: string }>()
const card = ref<HTMLElement[]>([])
let anchor: HTMLElement | null = null

async function show(key: string, group: NavGroup, e: Event) {
  if (group.items.length < 2 || open.value === key) return
  anchor = e.currentTarget as HTMLElement
  const box = anchor.getBoundingClientRect()
  at.value = { top: `${box.top}px`, left: `${box.right}px` }
  open.value = key
  document.addEventListener('keydown', onEscape)
  window.addEventListener('scroll', onScroll, true)
  await nextTick()
  const height = card.value[0]?.offsetHeight ?? 0
  const top = Math.max(8, Math.min(box.top, window.innerHeight - height - 8))
  at.value = { top: `${top}px`, left: `${box.right}px` }
}
function hide() {
  open.value = null
  document.removeEventListener('keydown', onEscape)
  window.removeEventListener('scroll', onScroll, true)
}
onBeforeUnmount(hide)

function onEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  e.stopPropagation()
  const inside = anchor?.contains(document.activeElement)
  hide()
  if (inside) anchor?.querySelector('a')?.focus()
}
function onScroll(e: Event) {
  if (!card.value[0]?.contains(e.target as Node)) hide()
}
function onLeave(e: MouseEvent) {
  if (!(e.currentTarget as HTMLElement).contains(document.activeElement)) hide()
}
function onFocusOut(e: FocusEvent) {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) hide()
}
// Escape returns focus to the icon, which must not reopen the card.
function onFocusIn(key: string, group: NavGroup, e: FocusEvent) {
  if (e.relatedTarget && (e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) return
  void show(key, group, e)
}
</script>

<template>
  <div :class="styles.rail">
    <nav :class="styles.part" :aria-label="t('nav.main')">
      <ul :class="styles.list">
        <li v-for="item in items" :key="item.id">
          <a
            :href="item.href"
            :class="styles.link"
            :title="item.label"
            :aria-current="item.id === current ? 'true' : undefined"
            @click="emit('select', item.id, $event)"
          >
            <PynIcon :name="item.icon ?? 'circle'" />
            <span :class="styles.hidden">{{ item.label }}</span>
            <template v-if="hasBadge(item)">
              <span :class="styles.badge" aria-hidden="true" data-count>{{ item.badge }}</span>
              <span :class="styles.hidden"
                >,
                {{
                  item.badgeLabel ?? t('nav.count', { count: item.badge }, Number(item.badge) || 2)
                }}</span
              >
            </template>
          </a>
        </li>
      </ul>
    </nav>
    <nav
      v-if="folded.length"
      :class="[styles.part, styles.folded]"
      :aria-label="sectionsLabel ?? t('nav.sections')"
      data-folded
    >
      <ul :class="styles.list">
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- hover and focus open the card of the link inside -->
        <li
          v-for="{ group, item, key } in folded"
          :key="key"
          @mouseenter="show(key, group, $event)"
          @mouseleave="onLeave"
          @focusin="onFocusIn(key, group, $event)"
          @focusout="onFocusOut"
        >
          <a
            :href="item.href"
            :class="styles.link"
            :title="group.items.length < 2 ? item.label : undefined"
            :aria-current="item.id === sectionCurrent ? 'page' : undefined"
            :aria-expanded="group.items.length > 1 ? open === key : undefined"
            :aria-controls="open === key ? cardId : undefined"
            @click="emit('select', item.id, $event)"
          >
            <PynIcon :name="item.icon ?? 'circle'" />
            <span :class="styles.hidden">{{ item.label }}</span>
          </a>
          <div v-if="open === key" :id="cardId" ref="card" :class="styles.flyout" :style="at">
            <div :class="styles.card" data-card>
              <p v-if="group.heading" :class="styles.heading">{{ group.heading }}</p>
              <ul :class="styles.cardList">
                <li v-for="other in group.items" :key="other.id">
                  <PynNavItem
                    :item="other"
                    :current="other.id === sectionCurrent"
                    @select="(id, e) => emit('select', id, e)"
                  />
                </li>
              </ul>
            </div>
          </div>
        </li>
      </ul>
    </nav>
    <button
      v-if="collapsed"
      type="button"
      :class="[styles.link, styles.expand]"
      :aria-label="t('nav.expand')"
      :title="t('nav.expand')"
      data-expand
      @click="emit('expand')"
    >
      <PynIcon name="sidebar" />
    </button>
  </div>
</template>
