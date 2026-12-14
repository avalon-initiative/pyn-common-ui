<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { ref, watch } from 'vue'
import styles from '../styles/PynSecretReveal.module.scss'
import { copyText } from '../utils/copy'

const props = withDefaults(
  defineProps<{
    secret: string
    message?: string
    /** An address holding the secret, offered as a second copy button. */
    link?: string
    linkLabel?: string
  }>(),
  { message: 'Copy this signing secret now. It is shown once.', linkLabel: 'Copy link' },
)
const emit = defineEmits<{ dismiss: [] }>()

const copied = ref<'secret' | 'link'>()
const copyFailed = ref(false)

watch(
  () => props.secret,
  () => {
    copied.value = undefined
    copyFailed.value = false
  },
)

async function copy(what: 'secret' | 'link') {
  const done = await copyText(what === 'secret' ? props.secret : props.link!)
  copied.value = done ? what : undefined
  copyFailed.value = !done
}
</script>

<template>
  <div :class="styles.secret" role="status">
    <strong>{{ message }}</strong>
    <p v-if="$slots.default" :class="styles.note"><slot /></p>
    <code :class="styles.code">{{ secret }}</code>
    <p v-if="copyFailed" :class="styles.error" role="status">Could not copy</p>
    <div :class="styles.actions">
      <button type="button" :class="styles.button" @click="copy('secret')">
        {{ copied === 'secret' ? 'Copied' : 'Copy' }}
      </button>
      <button v-if="link" type="button" :class="styles.button" data-copy-link @click="copy('link')">
        {{ copied === 'link' ? 'Copied' : linkLabel }}
      </button>
      <button type="button" :class="styles.button" @click="emit('dismiss')">Done</button>
    </div>
  </div>
</template>
