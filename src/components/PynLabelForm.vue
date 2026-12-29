<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import PynLabelChip from './PynLabelChip.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynLabelForm.module.scss'
import { useT } from '../state/i18n.state'
import { labelHex } from '../state/issue.state'
import type { IssueLabel, NewLabel } from '../types/issue.types'

const DEFAULT_COLOR = 'ededed'

const props = defineProps<{
  /** The label being edited; without one the fields start empty. */
  label?: IssueLabel
  submitLabel: string
  busy?: boolean
  /** Why the save failed, and what is wrong with a field. */
  error?: string
  nameError?: string
  colorError?: string
  descriptionError?: string
}>()
const emit = defineEmits<{ save: [label: NewLabel]; cancel: [] }>()
const { t } = useT()
const id = useId()

const name = ref(props.label?.name ?? '')
const color = ref(props.label?.color ?? `#${DEFAULT_COLOR}`)
const description = ref(props.label?.description ?? '')
const hex = computed(() => labelHex(color.value.trim()))

const tried = ref(false)
const nameProblem = computed(() =>
  tried.value && !name.value.trim() ? t('labelForm.problem.name') : props.nameError,
)
const colorProblem = computed(() =>
  tried.value && !hex.value ? t('labelForm.problem.color') : props.colorError,
)

const nameField = ref<InstanceType<typeof PynTextField> | null>(null)
onMounted(() => nameField.value?.focus())

function submit() {
  tried.value = true
  if (!name.value.trim() || !hex.value || props.busy) return
  emit('save', {
    name: name.value.trim(),
    color: hex.value,
    description: description.value.trim(),
  })
}
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Escape from any field cancels -->
  <form
    :class="styles.form"
    :aria-label="label?.name ?? t('labelForm.label')"
    data-label-form
    novalidate
    @submit.prevent="submit"
    @keydown.esc.prevent="emit('cancel')"
  >
    <div :class="styles.preview">
      <span :class="styles.hidden">{{ t('labelForm.preview') }}</span>
      <PynLabelChip :name="name.trim() || t('labelForm.preview')" :color="color.trim()" />
    </div>
    <div :class="styles.fields">
      <PynTextField
        ref="nameField"
        v-model="name"
        :class="styles.name"
        :label="t('labelForm.name')"
        required
        :error="nameProblem"
        :disabled="busy"
      />
      <PynTextField
        v-model="description"
        :class="styles.description"
        :label="t('labelForm.description')"
        :error="descriptionError"
        :disabled="busy"
      />
      <div :class="styles.color">
        <PynTextField
          v-model="color"
          :label="t('labelForm.color')"
          :help="t('labelForm.colorHelp')"
          mono
          required
          :error="colorProblem"
          :disabled="busy"
        />
        <input
          :id="id"
          :class="styles.swatch"
          type="color"
          :aria-label="t('labelForm.pick')"
          :value="hex ?? `#${DEFAULT_COLOR}`"
          :disabled="busy"
          @input="color = ($event.target as HTMLInputElement).value"
        />
      </div>
    </div>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div :class="styles.actions">
      <button type="button" :class="styles.cancel" data-cancel @click="emit('cancel')">
        {{ t('labelForm.cancel') }}
      </button>
      <button type="submit" :class="styles.submit" :disabled="busy" data-submit>
        {{ busy ? t('labelForm.saving') : submitLabel }}
      </button>
    </div>
  </form>
</template>
