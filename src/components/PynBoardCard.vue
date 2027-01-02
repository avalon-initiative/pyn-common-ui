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
import type { BoardCard, BoardStatus } from '../types/board.types'
import type { MenuItem } from '../types/shell.types'

const props = defineProps<{
  card: BoardCard
  statuses: BoardStatus[]
  busy?: boolean
}>()
const emit = defineEmits<{
  move: [status: number | null]
  remove: []
  dragstart: []
  dragend: []
}>()
const { t } = useT()

const MAX_ASSIGNEES = 3
const key = computed(() => cardKey(props.card))
const label = computed(() => `${props.card.name}#${props.card.issue.number}`)
const items = computed<MenuItem[]>(() => [
  { id: 'heading', label: t('boardCard.moveTo'), heading: true },
  ...[{ id: null, name: t('board.noStatus') }, ...props.statuses].map((s) => ({
    id: `status:${s.id ?? ''}`,
    label: s.name,
    checked: s.id === props.card.status,
  })),
  { id: 'separator', label: '', separator: true },
  { id: 'remove', label: t('boardCard.remove'), icon: 'trash' },
])
function select(id: string) {
  if (props.busy) return
  if (id === 'remove') return emit('remove')
  const value = id.slice('status:'.length)
  const status = value ? Number(value) : null
  if (status !== props.card.status) emit('move', status)
}
const assigned = computed(() =>
  t('boardCard.assignedTo', {
    names: (props.card.issue.assignees ?? []).map((a) => a.user).join(', '),
  }),
)
function start(e: DragEvent) {
  // Firefox starts no drag without data.
  e.dataTransfer?.setData('text/plain', key.value)
  emit('dragstart')
}
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- pointer drag; the menu moves the card from the keyboard -->
  <li
    :class="styles.card"
    :draggable="!busy"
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
    <a v-if="card.issue.href" :href="card.issue.href" :class="styles.title" draggable="false">{{
      card.issue.title
    }}</a>
    <span v-else :class="styles.title">{{ card.issue.title }}</span>
    <div v-if="card.issue.labels.length || card.issue.teamAssignees?.length" :class="styles.chips">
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
