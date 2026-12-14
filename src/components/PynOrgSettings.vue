<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { ref, watch } from 'vue'
import PynSettingsSection from './PynSettingsSection.vue'
import styles from '../styles/PynOrgSettings.module.scss'
import { READ_ONLY_CHOICES, REPO_ROLES, readOnlyChoice, readOnlyValue } from '../state/org.state'
import type { OrgSettings, ReadOnlyChoice } from '../types/org.types'

const props = withDefaults(
  defineProps<{
    settings: OrgSettings
    /** Roles offered as the base role for new repositories. */
    roles?: string[]
    busy?: boolean
    /** Disables every control that writes; the current settings stay shown. */
    readonly?: boolean
    error?: string
  }>(),
  { roles: () => REPO_ROLES },
)
const emit = defineEmits<{ save: [OrgSettings] }>()

const choice = ref<ReadOnlyChoice>(readOnlyChoice(props.settings.exclusive_read_only))
const baseRole = ref(props.settings.base_role ?? '')
watch(
  () => props.settings,
  (s) => {
    choice.value = readOnlyChoice(s.exclusive_read_only)
    baseRole.value = s.base_role ?? ''
  },
)

// The server replaces the whole settings object, so every field is sent.
function submit() {
  if (!props.readonly)
    emit('save', {
      exclusive_read_only: readOnlyValue(choice.value),
      base_role: baseRole.value || null,
    })
}
</script>

<template>
  <PynSettingsSection title="Repository defaults" plain>
    <form :class="styles.form" @submit.prevent="submit">
      <label :class="styles.field"
        >Make exclusive files read-only until locked
        <select v-model="choice" :class="styles.input" :disabled="busy || readonly">
          <option v-for="c in READ_ONLY_CHOICES" :key="c.value" :value="c.value">
            {{ c.label }}
          </option>
        </select>
      </label>
      <span :class="styles.hint">
        A courtesy in work trees: the server still publishes an exclusive path only for the account
        that holds its lock. A repository's own policy file overrides this.
      </span>
      <label :class="styles.field"
        >Base role for new repositories
        <select
          v-model="baseRole"
          :class="styles.input"
          :disabled="busy || readonly"
          aria-describedby="pyn-org-base-role-hint"
          data-base-role
        >
          <option value="">None</option>
          <option v-for="r in roles" :key="r" :value="r">{{ r }}</option>
        </select>
      </label>
      <span id="pyn-org-base-role-hint" :class="styles.hint">
        Every organization member holds this role on a repository created after the change. Each
        repository can change its own base role on its access page.
      </span>
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <button type="submit" :class="styles.primary" :disabled="busy || readonly">Save</button>
    </form>
  </PynSettingsSection>
</template>
