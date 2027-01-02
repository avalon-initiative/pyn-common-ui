<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import PynBoardForm from './PynBoardForm.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynLoading from './PynLoading.vue'
import PynTeamChip from './PynTeamChip.vue'
import styles from '../styles/PynBoardList.module.scss'
import { useT } from '../state/i18n.state'
import type { Board, NewBoard } from '../types/board.types'
import type { IssueTeam } from '../types/issue.types'

const props = withDefaults(
  defineProps<{
    boards: Board[]
    /** Offers Create Board. */
    canCreate?: boolean
    /** Teams a board may be created for. */
    teams?: IssueTeam[]
    /** Offers an organization board in the form. */
    allowOrganization?: boolean
    loading?: boolean
    /** Why the list could not be loaded. */
    error?: string
    busy?: boolean
    createError?: string
    titleError?: string
    descriptionError?: string
    teamError?: string
  }>(),
  { teams: () => [], allowOrganization: true },
)
/** Whether the create form is open; it closes once the board is created. */
const creating = defineModel<boolean>('creating', { default: false })
const emit = defineEmits<{
  create: [board: NewBoard]
  dirty: [dirty: boolean]
}>()
const { t } = useT()

const submitted = ref(false)
watch(
  () => [props.busy, props.boards.length] as const,
  ([busy, count], [wasBusy, before]) => {
    if (!submitted.value) return
    const failed = !!(
      props.createError ||
      props.titleError ||
      props.descriptionError ||
      props.teamError
    )
    if (count > before || (wasBusy && !busy && !failed)) creating.value = false
  },
)
const root = ref<HTMLElement | null>(null)
watch(creating, async (open) => {
  submitted.value = false
  if (open) return
  await nextTick()
  root.value?.querySelector<HTMLElement>('[data-new-board]')?.focus()
})
function create(board: NewBoard) {
  submitted.value = true
  emit('create', board)
}
</script>

<template>
  <div ref="root" :class="styles.page">
    <header :class="styles.header">
      <h1 :class="styles.heading">{{ t('boardList.heading') }}</h1>
      <button
        v-if="canCreate"
        type="button"
        :class="styles.new"
        :disabled="creating"
        data-new-board
        @click="creating = true"
      >
        {{ t('boardList.new') }}
      </button>
    </header>
    <div v-if="canCreate && creating" :class="styles.newBox">
      <PynBoardForm
        :teams="teams"
        :allow-organization="allowOrganization"
        :busy="busy"
        :error="createError"
        :title-error="titleError"
        :description-error="descriptionError"
        :team-error="teamError"
        @save="create"
        @dirty="emit('dirty', $event)"
        @cancel="creating = false"
      />
    </div>
    <PynLoading v-if="loading" variant="block" />
    <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div v-else-if="!boards.length" :class="styles.box">
      <PynEmptyState
        compact
        kind="empty"
        :title="t('boardList.empty.title')"
        :description="canCreate ? t('boardList.empty.create') : t('boardList.empty.read')"
      />
    </div>
    <ul v-else :class="[styles.box, styles.rows]" :aria-label="t('boardList.label')">
      <li v-for="b in boards" :key="b.number" :class="styles.row" data-board>
        <div :class="styles.about">
          <h2 :class="styles.title">
            <a v-if="b.href" :href="b.href">{{ b.title }}</a>
            <template v-else>{{ b.title }}</template>
          </h2>
          <p v-if="b.description" :class="styles.description">{{ b.description }}</p>
        </div>
        <div :class="styles.meta">
          <PynTeamChip v-if="b.team" :name="b.team.name" :href="b.team.href" />
          <span v-else :class="styles.owner">{{
            b.scope === 'teams' ? t('boardList.teamGone') : t('boardList.organization')
          }}</span>
          <span :class="styles.owner">{{ t('boardList.statuses', b.statuses.length) }}</span>
        </div>
      </li>
    </ul>
  </div>
</template>
