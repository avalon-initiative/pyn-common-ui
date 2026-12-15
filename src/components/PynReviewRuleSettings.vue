<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, reactive, useId, watch } from 'vue'
import PynSettingsRow from './PynSettingsRow.vue'
import PynSettingsSection from './PynSettingsSection.vue'
import PynSettingsToggle from './PynSettingsToggle.vue'
import styles from '../styles/PynReviewRuleSettings.module.scss'
import type { PullReviewRule } from '../types/pull-request.types'

const props = defineProps<{
  rule: PullReviewRule
  /** Shows the rule without the controls that change it. */
  readonly?: boolean
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ save: [PullReviewRule] }>()

const MAX_APPROVALS = 10
const id = useId()
const form = reactive<PullReviewRule>({ ...props.rule })
watch(
  () => props.rule,
  (r) => Object.assign(form, r),
)
const valid = computed(
  () =>
    Number.isInteger(form.required_approvals) &&
    form.required_approvals >= 0 &&
    form.required_approvals <= MAX_APPROVALS,
)
const changed = computed(
  () =>
    form.required_approvals !== props.rule.required_approvals ||
    form.dismiss_stale_approvals !== props.rule.dismiss_stale_approvals ||
    form.block_on_requested_changes !== props.rule.block_on_requested_changes,
)
const save = () => valid.value && changed.value && !props.busy && emit('save', { ...form })
</script>

<template>
  <form :class="styles.form" data-review-rule @submit.prevent="save">
    <PynSettingsSection
      title="Pull Request Reviews"
      description="Applies to every pull request in this repository and is checked when one is merged. Approvals count from people other than the author."
    >
      <PynSettingsRow
        title="Required approvals"
        :help="`Approving reviews needed before merging, 0 to ${MAX_APPROVALS}. 0 needs none.`"
        :label-for="`${id}-approvals`"
      >
        <input
          :id="`${id}-approvals`"
          v-model.number="form.required_approvals"
          :class="styles.number"
          type="number"
          min="0"
          :max="MAX_APPROVALS"
          step="1"
          required
          :disabled="readonly || busy"
          :aria-invalid="!valid || undefined"
          data-approvals
        />
      </PynSettingsRow>
      <PynSettingsToggle
        v-model="form.dismiss_stale_approvals"
        title="Dismiss stale approvals"
        help="Only approvals given on the current head commit count; a new push needs new approvals."
        :disabled="readonly || busy"
      />
      <PynSettingsToggle
        v-model="form.block_on_requested_changes"
        title="Block on requested changes"
        help="A standing request for changes blocks the merge until it is dismissed or replaced by an approval."
        :disabled="readonly || busy"
      />
      <template v-if="!readonly" #footer>
        <button type="submit" :class="styles.save" :disabled="!valid || !changed || busy" data-save>
          {{ busy ? 'Saving…' : 'Save changes' }}
        </button>
      </template>
    </PynSettingsSection>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
  </form>
</template>
