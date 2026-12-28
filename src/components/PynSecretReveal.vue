<script setup lang="ts">
import PynCopyButton from './PynCopyButton.vue'
import styles from '../styles/PynSecretReveal.module.scss'
import { useT } from '../state/i18n.state'

defineProps<{
  secret: string
  message?: string
  /** Accessible name of the secret's copy button; it should start with "Copy". */
  copyName?: string
  /** An address holding the secret, offered as a second copy button. */
  link?: string
  linkLabel?: string
}>()
const emit = defineEmits<{ dismiss: [] }>()
const { t } = useT()
</script>

<template>
  <div :class="styles.secret" role="status">
    <strong>{{ message ?? t('secretReveal.message') }}</strong>
    <p v-if="$slots.default" :class="styles.note"><slot /></p>
    <div :class="styles.value">
      <code :class="styles.code">{{ secret }}</code>
      <PynCopyButton :text="secret" :name="copyName ?? t('secretReveal.copyName')" />
    </div>
    <div :class="styles.actions">
      <PynCopyButton
        v-if="link"
        :text="link"
        :label="linkLabel ?? t('secretReveal.copyLink')"
        data-copy-link
      />
      <button type="button" :class="styles.button" @click="emit('dismiss')">
        {{ t('secretReveal.done') }}
      </button>
    </div>
  </div>
</template>
