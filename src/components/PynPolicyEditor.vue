<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, useId } from 'vue'
import PynTextEditor from './PynTextEditor.vue'
import styles from '../styles/PynPolicyEditor.module.scss'
import type { PolicyProblem } from '../types/policy.types'

const text = defineModel<string>('text', { required: true })
const props = defineProps<{
  headRevision?: number | string
  dirty?: boolean
  saving?: boolean
  readonly?: boolean
  disabled?: boolean
  /** 1-based lines to mark as invalid without a message. */
  problemLines?: number[]
  /** Problems to mark by line; each message shows on hover or caret focus. */
  problems?: PolicyProblem[]
}>()
const emit = defineEmits<{ save: []; revert: [] }>()
const id = useId()

const canSave = computed(() => !!props.dirty && !props.disabled && !props.readonly && !props.saving)
const onShortcut = () => {
  if (canSave.value) emit('save')
}
</script>

<template>
  <section :class="styles.editor">
    <div :class="styles.head">
      <label :for="id" :class="styles.label">Policy (.pyn/pyn.toml)</label>
      <span v-if="headRevision !== undefined" :class="styles.revision"
        >Head revision {{ headRevision }}</span
      >
    </div>
    <PynTextEditor
      :id="id"
      v-model:text="text"
      highlight="toml"
      :problem-lines="problemLines"
      :problems="problems"
      :readonly="readonly || saving"
      :disabled="disabled"
      @save="onShortcut"
    />
    <slot name="notice" />
    <p v-if="readonly" :class="styles.hint">You can read the policy but not change it.</p>
    <div :class="styles.actions">
      <button
        type="button"
        :class="styles.primary"
        :disabled="disabled || readonly || saving || !dirty"
        @click="emit('save')"
      >
        {{ saving ? 'Saving…' : 'Save' }}
      </button>
      <button
        type="button"
        :class="styles.button"
        :disabled="disabled || readonly || saving || !dirty"
        @click="emit('revert')"
      >
        Revert
      </button>
      <span v-if="dirty && !saving" :class="styles.status">Unsaved changes</span>
    </div>
  </section>
</template>
