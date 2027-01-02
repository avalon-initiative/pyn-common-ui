<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynDialog from './PynDialog.vue'
import PynTextArea from './PynTextArea.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynBoardEditDialog.module.scss'
import { useT } from '../state/i18n.state'
import { MAX_BOARD_TITLE } from '../state/board.state'
import type { Board, BoardEdit } from '../types/board.types'

const props = defineProps<{
  open: boolean
  board: Board
  busy?: boolean
  error?: string
  titleError?: string
  descriptionError?: string
  deleteError?: string
}>()
const emit = defineEmits<{ close: []; save: [edit: BoardEdit]; delete: [] }>()
const { t } = useT()
const form = useId()

const title = ref('')
const description = ref('')
const tried = ref(false)
const sent = ref(false)
const asking = ref(false)
const confirmed = ref(false)
watch(
  [() => props.open, () => props.board.number],
  ([open]) => {
    asking.value = false
    if (!open) return
    title.value = props.board.title
    description.value = props.board.description
    tried.value = false
    sent.value = false
  },
  { immediate: true },
)
const problem = computed(() =>
  tried.value && !title.value.trim() ? t('boardEditDialog.nameProblem') : undefined,
)
function save() {
  tried.value = true
  const name = title.value.trim()
  if (!name || props.busy) return
  const edit: BoardEdit = {}
  if (name !== props.board.title) edit.title = name
  const text = description.value.trim()
  if (text !== props.board.description) edit.description = text
  if (!Object.keys(edit).length) return emit('close')
  sent.value = true
  emit('save', edit)
}
// Closes once the saved values arrive, or a write ends without a refusal.
watch(
  () => [props.busy, props.board.title, props.board.description] as const,
  ([busy, name, text], [wasBusy]) => {
    if (!props.open || !sent.value || busy) return
    const refused = !!(props.error || props.titleError || props.descriptionError)
    const arrived = name === title.value.trim() && text === description.value.trim()
    if (!arrived && (!wasBusy || refused)) return
    sent.value = false
    emit('close')
  },
)
function askDelete() {
  confirmed.value = false
  asking.value = true
}
function confirmDelete() {
  // A refused delete must not be read as the earlier save finishing.
  sent.value = false
  confirmed.value = true
  emit('delete')
}
</script>

<template>
  <PynDialog :open="open" :title="t('boardEditDialog.heading')" @close="emit('close')">
    <form :id="form" :class="styles.form" novalidate @submit.prevent="save">
      <PynTextField
        v-model="title"
        :label="t('boardEditDialog.name')"
        :error="problem ?? titleError"
        :maxlength="MAX_BOARD_TITLE"
        :counter="false"
        required
      />
      <PynTextArea
        v-model="description"
        :label="t('boardEditDialog.description')"
        :error="descriptionError"
        :rows="3"
      />
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <button type="button" :class="styles.delete" :disabled="busy" data-delete @click="askDelete">
        {{ t('boardEditDialog.delete') }}
      </button>
      <button type="button" :class="styles.cancel" @click="emit('close')">
        {{ t('boardEditDialog.cancel') }}
      </button>
      <button type="submit" :form="form" :class="styles.submit" :disabled="busy">
        {{ busy && sent ? t('boardEditDialog.saving') : t('boardEditDialog.save') }}
      </button>
    </template>
    <PynConfirmDialog
      :open="open && asking"
      :title="t('boardEditDialog.confirm.title')"
      :confirm-label="t('boardEditDialog.confirm.action')"
      :cancel-label="t('boardEditDialog.confirm.cancel')"
      danger
      :busy="busy"
      :error="confirmed ? deleteError : undefined"
      @confirm="confirmDelete"
      @close="asking = false"
    >
      <p>{{ t('boardEditDialog.confirm.body', { name: board.title }) }}</p>
    </PynConfirmDialog>
  </PynDialog>
</template>
