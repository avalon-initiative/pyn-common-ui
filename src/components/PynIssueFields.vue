<script setup lang="ts">
import { ref, useId } from 'vue'
import PynMarkdown from './PynMarkdown.vue'
import PynMarkdownEditor from './PynMarkdownEditor.vue'
import PynSelect from './PynSelect.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynIssueFields.module.scss'
import { useT } from '../state/i18n.state'
import { isMultiField } from '../state/issue-form.state'
import type { IssueFormField, IssueFormValues } from '../types/issue-form.types'

const props = defineProps<{
  fields: readonly IssueFormField[]
  /** Ids of required fields to mark as missing. */
  missing?: readonly string[]
  disabled?: boolean
  /** With `name`, the repository the previews resolve links in. */
  owner?: string
  name?: string
}>()
const values = defineModel<IssueFormValues>({ default: () => ({}) })
const { t } = useT()
const uid = useId()

const root = ref<HTMLElement | null>(null)
const editors = ref<InstanceType<typeof PynMarkdownEditor>[]>([])
defineExpose({
  focusInvalid: () => {
    const invalid = root.value?.querySelector<HTMLElement>('[aria-invalid="true"]')
    // An editor on Preview hides its textarea; its own focus goes back to Write.
    const editor = editors.value.find((e) => e.$el.contains(invalid))
    return editor ? editor.focus() : invalid?.focus()
  },
})

const text = (id: string) => [values.value[id] ?? ''].flat()[0] ?? ''
const chosen = (id: string) => [values.value[id] ?? []].flat()
const set = (id: string, v: string | string[]) => (values.value = { ...values.value, [id]: v })
function toggle(f: IssueFormField, option: string, on: boolean) {
  const now = chosen(f.id)
  set(
    f.id,
    (f.options ?? []).filter((o) => (o === option ? on : now.includes(o))),
  )
}
const problem = (id: string) =>
  props.missing?.includes(id) ? t('newIssue.fieldRequired') : undefined
const choices = (f: IssueFormField) => [
  { value: '', label: f.required ? t('newIssue.chooseOption') : t('newIssue.none') },
  ...(f.options ?? []).map((o) => ({ value: o, label: o })),
]
</script>

<template>
  <div ref="root" :class="styles.fields">
    <template v-for="f in fields" :key="f.id">
      <PynMarkdown
        v-if="f.type === 'markdown'"
        :source="[f.value ?? ''].flat().join('\n')"
        :owner="owner"
        :name="name"
        :data-field="f.id"
      />
      <PynMarkdownEditor
        v-else-if="f.type === 'textarea'"
        ref="editors"
        :model-value="text(f.id)"
        :label="f.label"
        :help="f.description"
        :placeholder="f.placeholder"
        :required="f.required"
        :error="problem(f.id)"
        :disabled="disabled"
        :rows="5"
        :owner="owner"
        :name="name"
        :data-field="f.id"
        @update:model-value="set(f.id, $event)"
      />
      <PynTextField
        v-else-if="f.type === 'input'"
        :model-value="text(f.id)"
        :label="f.label"
        :help="f.description"
        :placeholder="f.placeholder"
        :required="f.required"
        :error="problem(f.id)"
        :disabled="disabled"
        :data-field="f.id"
        @update:model-value="set(f.id, $event)"
      />
      <fieldset
        v-else-if="isMultiField(f)"
        :class="styles.group"
        :disabled="disabled"
        :aria-describedby="
          [f.description && `${uid}-${f.id}-help`, problem(f.id) && `${uid}-${f.id}-error`]
            .filter(Boolean)
            .join(' ') || undefined
        "
        :data-field="f.id"
      >
        <legend :class="styles.legend">
          {{ f.label }}<span v-if="f.required" :class="styles.required" aria-hidden="true"> *</span>
        </legend>
        <p v-if="f.description" :id="`${uid}-${f.id}-help`" :class="styles.help">
          {{ f.description }}
        </p>
        <label v-for="o in f.options" :key="o" :class="styles.option">
          <input
            type="checkbox"
            :checked="chosen(f.id).includes(o)"
            :aria-invalid="!!problem(f.id) || undefined"
            @change="toggle(f, o, ($event.target as HTMLInputElement).checked)"
          />
          <span>{{ o }}</span>
        </label>
        <p v-if="problem(f.id)" :id="`${uid}-${f.id}-error`" :class="styles.error" role="alert">
          {{ problem(f.id) }}
        </p>
      </fieldset>
      <PynSelect
        v-else
        :model-value="text(f.id)"
        :label="f.label"
        :help="f.description"
        :required="f.required"
        :error="problem(f.id)"
        :disabled="disabled"
        :options="choices(f)"
        :data-field="f.id"
        @update:model-value="set(f.id, $event ?? '')"
      />
    </template>
  </div>
</template>
