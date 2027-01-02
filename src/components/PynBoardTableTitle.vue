<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynBoardTableTitle.module.scss'
import { useT } from '../state/i18n.state'
import type { BoardTableRow } from '../types/board-table.types'

const props = defineProps<{
  row: BoardTableRow
  /** In the side panel: larger, and the title is not a button. */
  panel?: boolean
}>()
const emit = defineEmits<{ rename: [title: string]; open: [] }>()
const { t } = useT()
const errorId = useId()

const issue = computed(() => `#${props.row.number}`)
const pending = computed(() => !!props.row.pending?.includes('title'))
const error = computed(() => props.row.errors?.title)
const editing = ref(false)
const draft = ref('')
/** The title when the editor opened. */
let original = ''
const input = ref<HTMLInputElement | null>(null)
const pencil = ref<HTMLButtonElement | null>(null)

async function edit() {
  if (pending.value) return
  // A refused title is offered again.
  if (!error.value || !draft.value) draft.value = props.row.title
  original = props.row.title
  editing.value = true
  await nextTick()
  input.value?.select()
}
async function done(save: boolean, refocus: boolean) {
  if (!editing.value) return
  editing.value = false
  const title = draft.value.trim()
  if (save && title && title !== original && title !== props.row.title) emit('rename', title)
  else draft.value = ''
  if (!refocus) return
  await nextTick()
  pencil.value?.focus()
}
</script>

<template>
  <div :class="[styles.title, panel && styles.panel]" :aria-busy="pending || undefined">
    <div :class="styles.line">
      <span :class="[styles.state, row.state === 'open' ? styles.open : styles.closed]">
        <PynIcon :name="row.state === 'open' ? 'issue' : 'check-circle'" />
        <span :class="styles.hidden">{{
          row.state === 'open' ? t('boardTable.open') : t('boardTable.closed')
        }}</span>
      </span>
      <input
        v-if="editing"
        ref="input"
        v-model="draft"
        :class="styles.input"
        type="text"
        :aria-label="t('boardTable.titleInput', { issue })"
        @blur="done(true, false)"
        @keydown.enter.prevent="done(true, true)"
        @keydown.esc.prevent="done(false, true)"
      />
      <template v-else>
        <span v-if="panel" :class="styles.name">{{ row.title }}</span>
        <button v-else type="button" :class="styles.link" data-test="open" @click="emit('open')">
          {{ row.title }}
        </button>
        <span :class="styles.number">{{ issue }}</span>
        <span v-if="pending" :class="styles.spinner" role="status">
          <span :class="styles.hidden">{{
            t('boardTable.saving', { field: t('boardTable.title'), issue })
          }}</span>
        </span>
        <button
          v-if="row.canEdit"
          ref="pencil"
          type="button"
          :class="styles.pencil"
          :aria-label="t('boardTable.editTitle', { issue })"
          :aria-describedby="error ? errorId : undefined"
          @click="edit"
        >
          <PynIcon name="edit" />
        </button>
      </template>
    </div>
    <p v-if="error" :id="errorId" :class="styles.error" role="alert">{{ error }}</p>
  </div>
</template>
