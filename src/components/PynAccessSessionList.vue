<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref } from 'vue'
import styles from '../styles/PynAccessSessionList.module.scss'
import { newestFirst } from '../state/access-session.state'
import type { AccessSessionInfo } from '../types/access-session.types'
import PynAccessSessionItem from './PynAccessSessionItem.vue'

const props = withDefaults(
  defineProps<{
    sessions: AccessSessionInfo[]
    busy?: boolean
    error?: string
    /** Section heading; empty when the page header already names it. */
    title?: string
  }>(),
  { title: 'Access Sessions' },
)
const emit = defineEmits<{ end: [string] }>()

const ordered = computed(() => newestFirst(props.sessions))
const confirming = ref<string | null>(null)

function end(id: string) {
  confirming.value = null
  emit('end', id)
}
</script>

<template>
  <section :class="styles.page">
    <h2 v-if="title" :class="styles.heading">{{ title }}</h2>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <ul v-if="ordered.length" :class="styles.list">
      <PynAccessSessionItem v-for="s in ordered" :key="s.id" :session="s" show-user>
        <template v-if="s.state === 'active'" #actions>
          <form v-if="confirming === s.id" :class="styles.confirm" @submit.prevent="end(s.id)">
            <span>End this session?</span>
            <button type="submit" :class="styles.danger" :disabled="busy">End session</button>
            <button type="button" :class="styles.quiet" @click="confirming = null">Cancel</button>
          </form>
          <button
            v-else
            type="button"
            :class="styles.danger"
            :disabled="busy"
            :aria-label="`End session on ${s.user}`"
            @click="confirming = s.id"
          >
            End
          </button>
        </template>
      </PynAccessSessionItem>
    </ul>
    <p v-else :class="styles.empty">No administrator has acted as any account.</p>
  </section>
</template>
