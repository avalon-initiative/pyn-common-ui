<script setup lang="ts">
import PynDateField from './PynDateField.vue'
import PynTextField from './PynTextField.vue'
import { useT } from '../state/i18n.state'
import { MAX_SPRINT_TITLE } from '../state/sprint.state'

defineProps<{
  problems: { title?: string; start?: string; end?: string }
  now?: Date
}>()
const title = defineModel<string>('title', { required: true })
const startsOn = defineModel<string>('startsOn', { required: true })
const endsOn = defineModel<string>('endsOn', { required: true })
const { t } = useT()
</script>

<template>
  <PynTextField
    v-model="title"
    :label="t('sprint.form.name')"
    :error="problems.title"
    :maxlength="MAX_SPRINT_TITLE"
    :counter="false"
    autocomplete="off"
    required
  />
  <PynDateField
    v-model="startsOn"
    :label="t('sprint.form.start')"
    :error="problems.start"
    :now="now"
    required
  />
  <PynDateField
    v-model="endsOn"
    :label="t('sprint.form.end')"
    :error="problems.end"
    :min="startsOn || undefined"
    :now="now"
    required
  />
</template>
