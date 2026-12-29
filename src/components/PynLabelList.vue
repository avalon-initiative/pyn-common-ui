<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynLabelForm from './PynLabelForm.vue'
import PynLoading from './PynLoading.vue'
import styles from '../styles/PynLabelList.module.scss'
import { useT } from '../state/i18n.state'
import { labelHex } from '../state/issue.state'
import type { IssueLabel, NewLabel } from '../types/issue.types'

const props = defineProps<{
  labels: IssueLabel[]
  /** Offers New label, Edit and Delete. */
  canEdit?: boolean
  loading?: boolean
  /** Why the list could not be loaded. */
  error?: string
  /** A create, update or delete is running. */
  busy?: boolean
  saveError?: string
  nameError?: string
  colorError?: string
  descriptionError?: string
  deleteError?: string
}>()
/** The label whose form is open, `new` for a new one; closes once the save shows in `labels`. */
const editing = defineModel<number | 'new' | null>('editing', { default: null })
const emit = defineEmits<{
  create: [label: NewLabel]
  update: [label: NewLabel & { id: number }]
  delete: [id: number]
}>()
const { t } = useT()

const submitted = ref(false)
/** The name last sent to be created, and the ids listed then. */
const created = ref<{ name: string; ids: Set<number> } | null>(null)
const isListed = () =>
  !!created.value &&
  props.labels.some((l) => l.name === created.value!.name && !created.value!.ids.has(l.id))
const saved = computed(() =>
  editing.value === 'new'
    ? String(isListed())
    : JSON.stringify(props.labels.find((l) => l.id === editing.value)),
)
watch(
  () => [editing.value, saved.value] as const,
  ([id, now], [was, before]) => {
    if (id !== was) submitted.value = false
    else if (submitted.value && now !== before) editing.value = null
  },
)

const root = ref<HTMLElement | null>(null)
watch(editing, async (to, from) => {
  if (to !== null || from === null) return
  await nextTick()
  const opener = from === 'new' ? '[data-new-label]' : `[data-edit="${from}"]`
  root.value?.querySelector<HTMLElement>(opener)?.focus()
})

function create(label: NewLabel) {
  submitted.value = true
  created.value = { name: label.name, ids: new Set(props.labels.map((l) => l.id)) }
  emit('create', label)
}
function update(old: IssueLabel, label: NewLabel) {
  const same =
    label.name === old.name &&
    label.color === labelHex(old.color) &&
    label.description === (old.description ?? '')
  if (same) {
    editing.value = null
    return
  }
  submitted.value = true
  emit('update', { id: old.id, ...label })
}

const deletingId = ref<number | null>(null)
const deleting = computed(() => props.labels.find((l) => l.id === deletingId.value))
// `deleteError` belongs to a delete confirmed in the dialog that is open.
const confirmed = ref(false)
function askDelete(id: number) {
  deletingId.value = id
  confirmed.value = false
}
function confirmDelete(id: number) {
  confirmed.value = true
  emit('delete', id)
}
</script>

<template>
  <div ref="root" :class="styles.page">
    <div v-if="canEdit" :class="styles.toolbar">
      <button
        type="button"
        :class="styles.new"
        :disabled="editing === 'new'"
        data-new-label
        @click="editing = 'new'"
      >
        {{ t('labelList.new') }}
      </button>
    </div>
    <div v-if="canEdit && editing === 'new'" :class="styles.newBox">
      <PynLabelForm
        :submit-label="t('labelList.create')"
        :busy="busy"
        :error="saveError"
        :name-error="nameError"
        :color-error="colorError"
        :description-error="descriptionError"
        @save="create"
        @cancel="editing = null"
      />
    </div>
    <div :class="styles.box">
      <h2 :class="styles.header" aria-live="polite">
        {{ t('labelList.heading', labels.length) }}
      </h2>
      <PynLoading v-if="loading" variant="block" :class="styles.state" />
      <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <PynEmptyState
        v-else-if="!labels.length"
        compact
        kind="empty"
        icon="tag"
        :heading-level="3"
        :title="t('labelList.empty.title')"
        :description="t('labelList.empty.description')"
      />
      <ul v-else :class="styles.rows" :aria-label="t('labelList.label')">
        <li v-for="l in labels" :key="l.id" :class="styles.row" data-label>
          <PynLabelForm
            v-if="canEdit && editing === l.id"
            :class="styles.editor"
            :label="l"
            :submit-label="t('labelList.save')"
            :busy="busy"
            :error="saveError"
            :name-error="nameError"
            :color-error="colorError"
            :description-error="descriptionError"
            @save="update(l, $event)"
            @cancel="editing = null"
          />
          <template v-else>
            <span :class="styles.name">
              <PynLabelChip :name="l.name" :color="l.color" />
              <slot name="marker" :label="l" />
            </span>
            <span :class="styles.description">{{ l.description }}</span>
            <span v-if="canEdit" :class="styles.actions">
              <button
                type="button"
                :class="styles.action"
                :aria-label="t('labelList.editNamed', { name: l.name })"
                :data-edit="l.id"
                @click="editing = l.id"
              >
                {{ t('labelList.edit') }}
              </button>
              <button
                type="button"
                :class="styles.danger"
                :aria-label="t('labelList.deleteNamed', { name: l.name })"
                :data-delete="l.id"
                @click="askDelete(l.id)"
              >
                {{ t('labelList.delete') }}
              </button>
            </span>
          </template>
        </li>
      </ul>
    </div>
    <PynConfirmDialog
      :open="!!canEdit && !!deleting"
      :title="t('labelList.confirm.title')"
      :confirm-label="t('labelList.confirm.action')"
      :cancel-label="t('labelList.confirm.cancel')"
      danger
      :busy="busy"
      :error="confirmed ? deleteError : undefined"
      @confirm="deleting && confirmDelete(deleting.id)"
      @close="deletingId = null"
    >
      {{ t('labelList.confirm.body', { name: deleting?.name ?? '' }) }}
    </PynConfirmDialog>
  </div>
</template>
