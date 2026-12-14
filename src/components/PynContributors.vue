<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, useId } from 'vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynContributors.module.scss'
import { INSIGHT_WEEKS, commitContributors } from '../state/insights.state'
import { pluralize } from '../utils/plural'
import type { Commit } from '../types/commit.types'

const props = withDefaults(
  defineProps<{
    /** The same commits as `PynCommitActivity`; those before the window are left out. */
    commits: Commit[]
    now?: Date
    weeks?: number
    /** Most contributors listed. */
    max?: number
    title?: string
    /** People only, without counts or bars, for a side column. */
    compact?: boolean
    /** Older commits in the window were not loaded. */
    truncated?: boolean
  }>(),
  { weeks: INSIGHT_WEEKS, max: 8, title: 'Contributors' },
)
const id = useId()

const all = computed(() => commitContributors(props.commits, props.now ?? new Date(), props.weeks))
const shown = computed(() => all.value.slice(0, Math.max(0, props.max)))
const most = computed(() => all.value[0]?.commits ?? 0)
</script>

<template>
  <section :class="styles.card" :aria-labelledby="id">
    <h2 :id="id" :class="styles.title">{{ title }}</h2>
    <p :class="styles.note">
      {{ pluralize(all.length, 'author') }} in the last {{ pluralize(weeks, 'week') }}
    </p>
    <p v-if="truncated" :class="styles.note" data-truncated>
      Only the newest {{ pluralize(commits.length, 'commit') }} are counted.
    </p>
    <ol v-if="shown.length" :class="styles.list">
      <li v-for="c in shown" :key="c.account" :class="styles.item">
        <span v-if="compact" :class="styles.name">
          <PynPerson :name="c.account" :identity="c.identity" />
        </span>
        <template v-else>
          <div :class="styles.row">
            <span :class="styles.name"><PynPerson :name="c.account" :identity="c.identity" /></span>
            <span :class="styles.count">{{ pluralize(c.commits, 'commit') }}</span>
          </div>
          <span :class="styles.track" aria-hidden="true">
            <span :class="styles.fill" :style="{ width: `${(c.commits / most) * 100}%` }" />
          </span>
        </template>
      </li>
    </ol>
    <p v-if="all.length > shown.length" :class="styles.note" data-more>
      and {{ all.length - shown.length }} more
    </p>
  </section>
</template>
