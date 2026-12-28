<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynCopyButton from './PynCopyButton.vue'
import styles from '../styles/PynRecoveryCodes.module.scss'
import { useT } from '../state/i18n.state'
import { downloadText } from '../utils/download'

const props = withDefaults(defineProps<{ codes: string[]; filename?: string }>(), {
  filename: 'pyn-recovery-codes.txt',
})
const emit = defineEmits<{ saved: [] }>()

const { t } = useT()
const longest = computed(() => Math.max(0, ...props.codes.map((c) => c.length)))
</script>

<template>
  <section :class="styles.card">
    <h2 :class="styles.heading">Save Your Recovery Codes</h2>
    <p :class="styles.note" role="status">
      Each code signs you in once if you cannot use your other second step. They are shown only now,
      so keep them somewhere safe.
    </p>
    <ul :class="styles.codes" :style="{ '--pyn-code-chars': longest }">
      <li v-for="code in codes" :key="code" :class="styles.code">{{ code }}</li>
    </ul>
    <div :class="styles.actions">
      <PynCopyButton :text="codes.join('\n')" :name="t('recoveryCodes.copyName')" />
      <button
        type="button"
        :class="styles.button"
        @click="downloadText(filename, codes.join('\n') + '\n')"
      >
        Download
      </button>
      <button type="button" :class="styles.primary" @click="emit('saved')">I saved them</button>
    </div>
  </section>
</template>
