<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import PynIcon from './PynIcon.vue'
import PynRefText from './PynRefText.vue'
import styles from '../styles/PynCommitMessage.module.scss'
import { useT } from '../state/i18n.state'
import { commitBody, commitSubject } from '../utils/commit-message'

const props = defineProps<{
  /** The whole commit message; the first paragraph is the subject, the rest the description. */
  message: string
  /** Makes the subject a link. */
  href?: string
  /** The subject link covers the whole item around it (a positioned ancestor). */
  stretch?: boolean
  /** Keeps the subject on one line, cut with an ellipsis. */
  truncate?: boolean
}>()

const { t } = useT()
const id = useId()
const subject = computed(() => commitSubject(props.message) || t('commitMessage.none'))
const body = computed(() => commitBody(props.message))
const open = ref(false)
</script>

<template>
  <div :class="[styles.message, truncate && styles.truncate]">
    <div :class="styles.row">
      <a
        v-if="href"
        :href="href"
        :class="[styles.subject, stretch && styles.stretch]"
        :data-stretched="stretch || undefined"
        >{{ subject }}</a
      >
      <span v-else :class="styles.subject"><PynRefText :text="subject" /></span>
      <button
        v-if="body"
        type="button"
        :class="styles.toggle"
        :aria-expanded="open"
        :aria-controls="id"
        :aria-label="t('commitMessage.toggle', { subject })"
        :title="open ? t('commitMessage.hide') : t('commitMessage.show')"
        @click="open = !open"
      >
        <PynIcon name="more" />
      </button>
    </div>
    <pre
      v-if="body"
      v-show="open"
      :id="id"
      :class="styles.body"
      data-selectable
    ><PynRefText :text="body" /></pre>
  </div>
</template>
