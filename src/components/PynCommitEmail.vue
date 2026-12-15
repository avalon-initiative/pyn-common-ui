<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId, watch } from 'vue'
import PynSelect from './PynSelect.vue'
import PynSwitch from './PynSwitch.vue'
import styles from '../styles/PynCommitEmail.module.scss'
import type { AccountEmail, CommitEmail, CommitEmailChange } from '../types/account.types'

const props = defineProps<{
  commitEmail: CommitEmail
  /** The account's addresses; only verified ones are offered. */
  emails: AccountEmail[]
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ change: [CommitEmailChange] }>()

const id = useId()
const verified = computed(() => props.emails.filter((e) => e.verified))
const options = computed(() => verified.value.map((e) => ({ value: e.address, label: e.address })))
const fallback = () =>
  props.commitEmail.chosen ??
  (verified.value.find((e) => e.primary) ?? verified.value[0])?.address ??
  ''

// Local copies follow the server state and snap back to it when a change is refused.
const keepPrivate = ref(props.commitEmail.keep_private)
const selected = ref(fallback())
watch(
  () => [props.commitEmail, props.error, props.emails],
  () => {
    keepPrivate.value = props.commitEmail.keep_private
    selected.value = fallback()
  },
)

const locked = computed(() => keepPrivate.value && !verified.value.length)

function toggle(on: boolean) {
  keepPrivate.value = on
  if (on) emit('change', { keep_private: true })
  else if (selected.value) emit('change', { keep_private: false, address: selected.value })
}
function choose(address: string) {
  selected.value = address
  if (address && address !== props.commitEmail.chosen) {
    emit('change', { keep_private: false, address })
  }
}
</script>

<template>
  <section :class="styles.page" :aria-labelledby="`${id}-title`" :aria-busy="busy || undefined">
    <h2 :id="`${id}-title`" :class="styles.heading">Commit Email</h2>
    <p :class="styles.note">The address the server records on the commits you make.</p>
    <PynSwitch
      :model-value="keepPrivate"
      label="Keep my email address private"
      :disabled="busy || locked"
      :aria-describedby="`${id}-help`"
      @update:model-value="toggle"
    />
    <p :id="`${id}-help`" :class="styles.note">
      <template v-if="locked">Verify an address to use it on commits instead.</template>
      <template v-else-if="keepPrivate">None of your addresses appear on commits.</template>
      <template v-else>Commits carry the verified address you pick.</template>
    </p>
    <p v-if="keepPrivate" :class="styles.current" data-private>
      Commits use <strong :class="styles.address">{{ commitEmail.private_address }}</strong>
    </p>
    <PynSelect
      v-else
      :model-value="selected"
      label="Address on commits"
      :options="options"
      :disabled="busy"
      :class="styles.select"
      @update:model-value="choose"
    />
    <p v-if="busy" :class="styles.note" role="status">Saving…</p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
  </section>
</template>
