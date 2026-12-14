<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref } from 'vue'
import styles from '../styles/PynRepoPicker.module.scss'
import { filterRepos } from '../state/token.state'

const props = defineProps<{
  /** Repositories offered, as `owner/name`. */
  repos: string[]
  /** A short note shown beside a chosen repository, by `owner/name`. */
  notes?: Record<string, string>
}>()
const model = defineModel<string[]>({ default: () => [] })

const query = ref('')
const matches = computed(() =>
  filterRepos(props.repos, query.value).filter((r) => !model.value.includes(r)),
)

const select = (repo: string) => (model.value = [...model.value, repo])
const deselect = (repo: string) => (model.value = model.value.filter((r) => r !== repo))
</script>

<template>
  <div :class="styles.picker">
    <input
      v-model="query"
      @keydown.enter.prevent
      type="search"
      :class="styles.input"
      placeholder="Search repositories"
      aria-label="Search repositories"
    />
    <ul v-if="matches.length" :class="styles.matches">
      <li v-for="r in matches" :key="r">
        <button type="button" :class="styles.match" @click="select(r)">{{ r }}</button>
      </li>
    </ul>
    <p v-else :class="styles.hint">No repositories match.</p>
    <ul v-if="model.length" :class="styles.chips" aria-label="Selected repositories">
      <li v-for="r in model" :key="r" :class="styles.chip">
        {{ r }}
        <small v-if="notes?.[r]" :class="styles.note">{{ notes[r] }}</small>
        <button type="button" :aria-label="`Remove ${r}`" @click="deselect(r)">&times;</button>
      </li>
    </ul>
  </div>
</template>
