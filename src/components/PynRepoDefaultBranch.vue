<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import styles from '../styles/PynRepoDefaultBranch.module.scss'
import type { BranchOption } from '../types/branch.types'

const props = defineProps<{
  /** The repository's default branch. */
  current: string
  branches: BranchOption[]
  /** The repository has no commits, so any name may be typed. */
  empty?: boolean
  loading?: boolean
  busy?: boolean
  /** Disables the change. */
  readonly?: boolean
  /** The server's refusal, or why the branches could not be listed. */
  error?: string
}>()
const emit = defineEmits<{ change: [branch: string] }>()

const id = useId()
const chosen = ref(props.current)
const confirming = ref(false)
watch(
  () => props.current,
  (current) => (chosen.value = current),
)

const names = computed(() => {
  const listed = props.branches.map((b) => b.name)
  return listed.includes(props.current) ? listed : [props.current, ...listed]
})
const next = computed(() => chosen.value.trim())
const locked = computed(() => props.busy || props.readonly)
const changed = computed(() => !!next.value && next.value !== props.current)
const describedBy = computed(() => (props.error ? `${id}-help ${id}-error` : `${id}-help`))

function ask() {
  if (changed.value && !locked.value) confirming.value = true
}

function confirm() {
  confirming.value = false
  emit('change', next.value)
}
</script>

<template>
  <div :class="styles.row" data-default-branch-change>
    <div :class="styles.text">
      <label :for="`${id}-branch`" :class="styles.title">Default branch</label>
      <p :id="`${id}-help`" :class="styles.help">
        Requests that name no branch use it, and its .pyn/pyn.toml is the repository's policy.
        <template v-if="empty">With no commits yet, any valid name works.</template>
        <template v-else>Another branch must hold the same revision of that file.</template>
      </p>
    </div>
    <form :class="styles.control" @submit.prevent="ask">
      <input
        v-if="empty"
        :id="`${id}-branch`"
        v-model="chosen"
        :class="styles.input"
        required
        autocapitalize="none"
        autocomplete="off"
        spellcheck="false"
        :disabled="locked"
        :aria-invalid="!!error || undefined"
        :aria-describedby="describedBy"
      />
      <select
        v-else
        :id="`${id}-branch`"
        v-model="chosen"
        :class="styles.input"
        :disabled="locked || loading"
        :aria-invalid="!!error || undefined"
        :aria-describedby="describedBy"
      >
        <option v-for="name in names" :key="name" :value="name">{{ name }}</option>
      </select>
      <button type="submit" :class="styles.button" :disabled="locked || !changed">Update</button>
    </form>
    <p v-if="loading" :class="styles.status" role="status">Loading branches…</p>
    <p v-if="error" :id="`${id}-error`" :class="styles.error" role="alert">{{ error }}</p>
    <PynConfirmDialog
      :open="confirming"
      :title="`Change the default branch to ${next}?`"
      confirm-label="Change default branch"
      :busy="busy"
      @close="confirming = false"
      @confirm="confirm"
    >
      <ul :class="styles.effects" data-effects>
        <li>
          Requests that name no branch use <code>{{ next }}</code> instead of
          <code>{{ current }}</code>.
        </li>
        <li>
          The policy is read from <code>.pyn/pyn.toml</code> on <code>{{ next }}</code>.
        </li>
        <li>No branch is renamed or deleted.</li>
      </ul>
    </PynConfirmDialog>
  </div>
</template>
