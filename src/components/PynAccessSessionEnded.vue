<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { onMounted, ref, useId } from 'vue'
import styles from '../styles/PynAccessSessionEnded.module.scss'

defineProps<{ user?: string; busy?: boolean; error?: string }>()
const emit = defineEmits<{ leave: [] }>()

const titleId = useId()
const heading = ref<HTMLElement>()
// It replaces the page, so focus moves to it.
onMounted(() => heading.value?.focus())
</script>

<template>
  <section :class="styles.ended" :aria-labelledby="titleId">
    <h2 :id="titleId" ref="heading" :class="styles.title" tabindex="-1">
      The access session has ended
    </h2>
    <p :class="styles.text">
      Nothing more can be done as {{ user || 'that account' }}. Return to your own account to
      continue.
    </p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button type="button" :class="styles.primary" :disabled="busy" @click="emit('leave')">
      {{ busy ? 'Returning...' : 'Return to my account' }}
    </button>
  </section>
</template>
