<script setup lang="ts">
import { ref } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynPeopleSearch.module.scss'
import { useT } from '../state/i18n.state'

defineProps<{
  busy?: boolean
  placeholder?: string
  /** The field's accessible name, for searching something other than people. */
  label?: string
}>()
const emit = defineEmits<{ search: [q: string] }>()
const { t } = useT()

const query = ref('')

function submit() {
  emit('search', query.value.trim())
}
function clear() {
  query.value = ''
  emit('search', '')
}
</script>

<template>
  <form :class="styles.search" role="search" @submit.prevent="submit">
    <PynIcon name="search" :class="styles.icon" />
    <input
      v-model="query"
      type="search"
      maxlength="64"
      :class="styles.input"
      :placeholder="placeholder ?? t('peopleSearch.placeholder')"
      :aria-label="label ?? t('peopleSearch.label')"
      :aria-busy="busy"
    />
    <button
      v-if="query"
      type="button"
      :class="styles.clear"
      :aria-label="t('peopleSearch.clear')"
      @click="clear"
    >
      ×
    </button>
  </form>
</template>
