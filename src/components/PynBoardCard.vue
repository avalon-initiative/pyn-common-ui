<script setup lang="ts">
import { computed } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynIcon from './PynIcon.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynMenu from './PynMenu.vue'
import PynTeamChip from './PynTeamChip.vue'
import styles from '../styles/PynBoardCard.module.scss'
import { useT } from '../state/i18n.state'
import { cardKey } from '../state/board.state'
import { openSprints } from '../state/sprint.state'
import type { BoardCard, BoardStatus } from '../types/board.types'
import type { MenuItem } from '../types/shell.types'
import type { Sprint } from '../types/sprint.types'

const props = defineProps<{
  card: BoardCard
  statuses: BoardStatus[]
  busy?: boolean
  /** No drag and no menu. */
  readonly?: boolean
  /** The board's sprints; without them the menu and card show none. */
  sprints?: Sprint[]
  /** Names the card's sprint on it. */
  showSprint?: boolean
  /** The title emits `open`; a link still opens in a new tab. */
  openable?: boolean
  /** Offers Move Up and Move Down in the menu. */
  up?: boolean
  down?: boolean
}>()
const emit = defineEmits<{
  move: [status: number | null]
  remove: []
  addToSprint: [sprint: number]
  removeFromSprint: [sprint: number]
  dragstart: []
  dragend: []
  open: []
  shift: [by: -1 | 1]
}>()
const { t } = useT()

const MAX_ASSIGNEES = 3
const key = computed(() => cardKey(props.card))
const label = computed(() => `${props.card.name}#${props.card.issue.number}`)
const sprint = computed(() => props.sprints?.find((s) => s.number === props.card.sprint))
const sprintItems = computed<MenuItem[]>(() => {
  const open = openSprints(props.sprints ?? [])
  const held = !!sprint.value && props.card.sprint != null
  if (!open.length) return []
  return [
    { id: 'sprint-separator', label: '', separator: true },
    {
      id: 'sprint-heading',
      label: held ? t('boardCard.moveToSprint') : t('boardCard.addToSprint'),
      heading: true,
    },
    ...open.map((s) => ({
      id: `sprint:${s.number}`,
      label: s.title,
      checked: s.number === props.card.sprint,
    })),
    ...(held ? [{ id: 'unsprint', label: t('boardCard.removeFromSprint'), icon: 'close' }] : []),
  ]
})
const shifts = computed<MenuItem[]>(() => {
  const found: MenuItem[] = []
  if (props.up) found.push({ id: 'up', label: t('boardCard.moveUp'), icon: 'arrow-up' })
  if (props.down) found.push({ id: 'down', label: t('boardCard.moveDown'), icon: 'arrow-down' })
  if (found.length) found.push({ id: 'shift-separator', label: '', separator: true })
  return found
})
const items = computed<MenuItem[]>(() => [
  ...shifts.value,
  { id: 'heading', label: t('boardCard.moveTo'), heading: true },
  ...[{ id: null, name: t('board.noStatus') }, ...props.statuses].map((s) => ({
    id: `status:${s.id ?? ''}`,
    label: s.name,
    checked: s.id === props.card.status,
  })),
  ...sprintItems.value,
  { id: 'separator', label: '', separator: true },
  { id: 'remove', label: t('boardCard.remove'), icon: 'trash' },
])
function select(id: string) {
  if (props.busy) return
  if (id === 'remove') return emit('remove')
  if (id === 'up' || id === 'down') return emit('shift', id === 'up' ? -1 : 1)
  if (id === 'unsprint') return emit('removeFromSprint', props.card.sprint!)
  if (id.startsWith('sprint:')) {
    const to = Number(id.slice('sprint:'.length))
    if (to !== props.card.sprint) emit('addToSprint', to)
    return
  }
  const value = id.slice('status:'.length)
  const status = value ? Number(value) : null
  if (status !== props.card.status) emit('move', status)
}
const assigned = computed(() =>
  t('boardCard.assignedTo', {
    names: (props.card.issue.assignees ?? []).map((a) => a.user).join(', '),
  }),
)
function openTitle(e: MouseEvent) {
  if (!props.openable || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  emit('open')
}
function start(e: DragEvent) {
  // An image or selected text inside drags even when the card does not.
  if (props.readonly) return
  // Firefox starts no drag without data.
  e.dataTransfer?.setData('text/plain', key.value)
  emit('dragstart')
}
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- pointer drag; the menu moves the card from the keyboard -->
  <li
    :class="styles.card"
    :draggable="!busy && !readonly"
    :data-card="key"
    @dragstart="start"
    @dragend="emit('dragend')"
  >
    <div :class="styles.top">
      <span :class="styles.ref">{{ label }}</span>
      <span v-if="card.issue.state === 'closed'" :class="styles.closed">{{
        t('boardCard.closed')
      }}</span>
      <PynMenu
        v-if="!readonly"
        :class="styles.menu"
        :label="t('boardCard.actions', { issue: label })"
        :items="items"
        fixed
        :disabled="busy"
        @select="select"
      >
        <PynIcon name="more" />
      </PynMenu>
    </div>
    <a
      v-if="card.issue.href"
      :href="card.issue.href"
      :class="styles.title"
      draggable="false"
      @click="openTitle"
      >{{ card.issue.title }}</a
    >
    <button
      v-else-if="openable"
      type="button"
      :class="[styles.title, styles.open]"
      @click="emit('open')"
    >
      {{ card.issue.title }}
    </button>
    <span v-else :class="styles.title">{{ card.issue.title }}</span>
    <div
      v-if="
        card.issue.labels.length ||
        card.issue.teamAssignees?.length ||
        card.carriedOver ||
        (showSprint && sprint)
      "
      :class="styles.chips"
    >
      <span v-if="showSprint && sprint" :class="styles.sprint" data-sprint
        ><span :class="styles.hidden">{{ t('boardCard.sprint') }} </span>{{ sprint.title }}</span
      >
      <span v-if="card.carriedOver" :class="styles.sprint" data-carried>{{
        t('boardCard.carried')
      }}</span>
      <PynLabelChip
        v-for="l in card.issue.labels"
        :key="l.id"
        :name="l.name"
        :color="l.color"
        :description="l.description"
      />
      <PynTeamChip v-for="team in card.issue.teamAssignees" :key="team.slug" :name="team.name" />
    </div>
    <div v-if="card.issue.assignees?.length" :class="styles.assignees" :title="assigned">
      <PynAvatar
        v-for="a in card.issue.assignees.slice(0, MAX_ASSIGNEES)"
        :key="a.user"
        :username="a.user"
        :name="a.display_name"
        :src="a.avatar_url"
        size="sm"
        aria-hidden="true"
      />
      <span
        v-if="card.issue.assignees.length > MAX_ASSIGNEES"
        :class="styles.more"
        aria-hidden="true"
        >+{{ card.issue.assignees.length - MAX_ASSIGNEES }}</span
      >
      <span :class="styles.hidden">{{ assigned }}</span>
    </div>
  </li>
</template>
