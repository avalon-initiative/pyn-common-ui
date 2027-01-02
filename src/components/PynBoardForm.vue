<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PynSelect from './PynSelect.vue'
import PynTextArea from './PynTextArea.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynBoardForm.module.scss'
import { useT } from '../state/i18n.state'
import { useDirty } from '../state/dirty.state'
import { MAX_BOARD_TITLE } from '../state/board.state'
import type { NewBoard } from '../types/board.types'
import type { IssueTeam } from '../types/issue.types'

const props = withDefaults(
  defineProps<{
    /** Teams a board may be created for. */
    teams?: IssueTeam[]
    /** Offers an organization board. */
    allowOrganization?: boolean
    busy?: boolean
    error?: string
    titleError?: string
    descriptionError?: string
    teamError?: string
  }>(),
  { teams: () => [], allowOrganization: true },
)
const emit = defineEmits<{
  save: [board: NewBoard]
  cancel: []
  dirty: [dirty: boolean]
}>()
const { t } = useT()

// A team slug is never empty, so '' stands for the organization.
const ORGANIZATION = ''
const title = ref('')
const description = ref('')
const team = ref(props.allowOrganization ? ORGANIZATION : (props.teams[0]?.slug ?? ORGANIZATION))
const owners = computed(() => [
  ...(props.allowOrganization
    ? [{ value: ORGANIZATION, label: t('boardList.form.organization') }]
    : []),
  ...props.teams.map((x) => ({ value: x.slug, label: t('boardList.form.team', { name: x.name }) })),
])
const tried = ref(false)
const problem = computed(() =>
  tried.value && !title.value.trim() ? t('boardList.form.titleProblem') : undefined,
)

const dirty = useDirty(
  () => [title.value.trim(), description.value.trim()],
  (value) => emit('dirty', value),
)
onBeforeUnmount(() => dirty.value && emit('dirty', false))

const field = ref<InstanceType<typeof PynTextField> | null>(null)
onMounted(() => field.value?.focus())

function save() {
  tried.value = true
  if (!title.value.trim() || props.busy) return
  emit('save', {
    title: title.value.trim(),
    description: description.value.trim(),
    team: team.value || null,
  })
}
</script>

<template>
  <form :class="styles.form" novalidate @submit.prevent="save">
    <PynTextField
      ref="field"
      v-model="title"
      :label="t('boardList.form.title')"
      :error="problem ?? titleError"
      :maxlength="MAX_BOARD_TITLE"
      :counter="false"
      required
    />
    <PynSelect
      v-if="teams.length"
      v-model="team"
      :label="t('boardList.form.owner')"
      :options="owners"
      :error="teamError"
    />
    <PynTextArea
      v-model="description"
      :label="t('boardList.form.description')"
      :error="descriptionError"
      :rows="3"
      optional
    />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div :class="styles.actions">
      <button type="button" :class="styles.cancel" @click="emit('cancel')">
        {{ t('boardList.cancel') }}
      </button>
      <button type="submit" :class="styles.submit" :disabled="busy">
        {{ busy ? t('boardList.creating') : t('boardList.create') }}
      </button>
    </div>
  </form>
</template>
