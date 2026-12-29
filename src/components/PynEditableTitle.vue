<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynEditableTitle.module.scss'
import { useT } from '../state/i18n.state'

const props = defineProps<{
  title: string
  /** Shows the edit button beside the title; it opens an inline editor and emits `editTitle`. */
  editable?: boolean
  saving?: boolean
  error?: string
}>()
const emit = defineEmits<{ editTitle: []; saveTitle: [title: string] }>()

// The editor closes on Cancel, on an unchanged Save, or when the saved title arrives.
/** The title editor is open, and its text; an app that binds them can tell unsent text from none. */
const editing = defineModel<boolean>('editing', { default: false })
const typed = defineModel<string>('draft', { default: '' })
const field = ref<InstanceType<typeof PynTextField> | null>(null)
async function startEdit() {
  typed.value = props.title
  editing.value = true
  emit('editTitle')
  await nextTick()
  field.value?.focus()
}
function save() {
  const t = typed.value.trim()
  if (!t || props.saving) return
  if (t === props.title) editing.value = false
  else emit('saveTitle', t)
}
watch(
  () => props.title,
  () => (editing.value = false),
)
const { t } = useT()
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- delegated Escape from the focused control inside -->
  <form
    v-if="editing"
    :class="styles.editor"
    data-title-editor
    @submit.prevent="save"
    @keydown.esc="editing = false"
  >
    <PynTextField
      ref="field"
      v-model="typed"
      :class="styles.field"
      :label="t('editableTitle.title')"
      hide-label
      :maxlength="256"
      :counter="false"
      :error="error"
      :disabled="saving"
    />
    <div :class="styles.editActions">
      <button
        type="submit"
        :class="styles.save"
        :disabled="saving || !typed.trim()"
        data-save-title
      >
        {{ saving ? t('editableTitle.saving') : t('editableTitle.save') }}
      </button>
      <button type="button" :class="styles.cancel" :disabled="saving" @click="editing = false">
        {{ t('editableTitle.cancel') }}
      </button>
    </div>
  </form>
  <h1 v-else :class="styles.title">
    {{ title }}
    <slot name="suffix" />
    <button
      v-if="editable"
      type="button"
      :class="styles.edit"
      :aria-label="t('editableTitle.editTitle')"
      :title="t('editableTitle.editTitle')"
      @click="startEdit"
    >
      <PynIcon name="edit" />
    </button>
  </h1>
</template>
