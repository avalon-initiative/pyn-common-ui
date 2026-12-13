<script setup lang="ts">
import { ref } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynSettingsSection from './PynSettingsSection.vue'
import PynSettingsToggle from './PynSettingsToggle.vue'
import styles from '../styles/PynOrgAgentSetting.module.scss'

const props = defineProps<{
  /** Whether agent tokens work on the organization's repositories. */
  allowed: boolean
  busy?: boolean
  /** Disables the switch; the setting stays shown. */
  readonly?: boolean
  error?: string
}>()
const emit = defineEmits<{ change: [boolean] }>()

const confirming = ref(false)

function toggle(on: boolean) {
  if (on) emit('change', true)
  else confirming.value = true
}

function turnOff() {
  confirming.value = false
  emit('change', false)
}
</script>

<template>
  <PynSettingsSection title="Coding agents">
    <PynSettingsToggle
      :model-value="props.allowed"
      title="Allow agent tokens"
      help="Turned off, no agent token works on this organization's repositories and the locks agents hold here are released. It cannot stop an agent that signs in as a person or uses an ordinary token."
      :disabled="busy || readonly"
      @update:model-value="toggle"
    />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <PynConfirmDialog
      :open="confirming"
      title="Turn off agent tokens?"
      confirm-label="Turn off"
      danger
      :busy="busy"
      @confirm="turnOff"
      @close="confirming = false"
    >
      <p>
        Agent tokens stop working on this organization's repositories at once, whatever their owners
        may do there, and the locks agents hold here are released. You will not see whose agents
        were affected.
      </p>
    </PynConfirmDialog>
  </PynSettingsSection>
</template>
