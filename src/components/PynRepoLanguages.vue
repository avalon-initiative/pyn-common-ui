<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, useId } from 'vue'
import styles from '../styles/PynRepoLanguages.module.scss'
import { languageShares } from '../utils/languages'
import type { LanguageBytes } from '../types/repo.types'

const props = withDefaults(
  defineProps<{
    /** Bytes per language; shown as a bar and a list of shares, nothing when omitted or empty. */
    languages?: LanguageBytes[]
    /** Heading level. */
    level?: 2 | 3
  }>(),
  { level: 2 },
)
const id = useId()

const shares = computed(() => languageShares(props.languages ?? []))
</script>

<template>
  <section v-if="shares.length" :class="styles.languages" :aria-labelledby="id" data-languages>
    <component :is="`h${level}`" :id="id" :class="styles.title">Languages</component>
    <div :class="styles.bar" aria-hidden="true">
      <span
        v-for="l in shares"
        :key="l.name"
        :class="styles.segment"
        :style="{ flexGrow: l.bytes, backgroundColor: l.color }"
      />
    </div>
    <ul :class="styles.list" aria-label="Languages">
      <li v-for="l in shares" :key="l.name" :class="styles.language" data-language>
        <span :class="styles.dot" :style="{ backgroundColor: l.color }" aria-hidden="true" />
        <strong>{{ l.name }}</strong>
        <span :class="styles.percent">{{ l.percent < 0.1 ? '<0.1' : l.percent }}%</span>
      </li>
    </ul>
  </section>
</template>
