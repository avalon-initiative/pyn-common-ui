<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId } from 'vue'
import styles from '../styles/PynSelect.module.scss'
import { fieldDescribedBy } from '../state/text-field.state'
import type { SelectProps } from '../types/text-field.types'

const props = defineProps<SelectProps>()
const value = defineModel<string>({ default: '' })

const auto = useId()
const id = computed(() => props.id ?? auto)
const describedBy = computed(() =>
  fieldDescribedBy(id.value, { help: props.help, error: props.error }),
)
const select = ref<HTMLSelectElement | null>(null)
defineExpose({ focus: () => select.value?.focus() })
</script>

<template>
  <div :class="styles.field">
    <label :for="id" :class="[styles.label, hideLabel && styles.hidden]"
      >{{ label }}<span v-if="required" :class="styles.required" aria-hidden="true"> *</span
      ><span v-if="optional" :class="styles.optional"> (optional)</span></label
    >
    <select
      :id="id"
      ref="select"
      v-model="value"
      :class="styles.input"
      :name="name"
      :autocomplete="autocomplete"
      :disabled="disabled"
      :required="required"
      :aria-invalid="!!error || undefined"
      :aria-describedby="describedBy"
    >
      <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
      <option v-for="o in options" :key="o.value" :value="o.value" :disabled="o.disabled">
        {{ o.label }}
      </option>
    </select>
    <div v-if="help || error" :class="styles.notes">
      <p v-if="error" :id="`${id}-error`" :class="styles.error" role="alert">{{ error }}</p>
      <p v-if="help" :id="`${id}-help`" :class="styles.help">{{ help }}</p>
    </div>
  </div>
</template>
