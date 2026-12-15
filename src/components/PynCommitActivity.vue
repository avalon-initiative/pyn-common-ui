<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, useId } from 'vue'
import styles from '../styles/PynCommitActivity.module.scss'
import { INSIGHT_WEEKS, commitsPerWeek } from '../state/insights.state'
import { formatDate } from '../utils/datetime'
import { pluralize } from '../utils/plural'
import type { Commit } from '../types/commit.types'

const props = withDefaults(
  defineProps<{
    /** Commits of one branch made since `commitActivitySince(now, weeks)`, in any order. */
    commits: Commit[]
    now?: Date
    weeks?: number
    /** Named in the title. */
    branch?: string
    /** Older commits in the window were not loaded. */
    truncated?: boolean
  }>(),
  { weeks: INSIGHT_WEEKS },
)
const id = useId()

const bars = computed(() => commitsPerWeek(props.commits, props.now ?? new Date(), props.weeks))
const total = computed(() => bars.value.reduce((sum, w) => sum + w.count, 0))
const peak = computed(() => Math.max(...bars.value.map((w) => w.count), 0))
// Only the most recent of the busiest weeks is labelled.
const peakAt = computed(() => bars.value.map((w) => w.count).lastIndexOf(peak.value))
</script>

<template>
  <section :class="styles.card" :aria-labelledby="id">
    <h2 :id="id" :class="styles.title">
      Commits per Week<template v-if="branch"> on {{ branch }}</template>
    </h2>
    <p :class="styles.summary" data-total>
      {{ pluralize(total, 'commit') }} in the last {{ pluralize(weeks, 'week') }}
    </p>
    <p v-if="truncated" :class="styles.summary" data-truncated>
      Only the newest {{ pluralize(commits.length, 'commit') }} are counted, so older weeks may be
      short.
    </p>
    <template v-if="total">
      <div :class="styles.plot" aria-hidden="true">
        <div
          v-for="(w, i) in bars"
          :key="w.start"
          :class="styles.column"
          :title="`Week from ${formatDate(w.start)}: ${pluralize(w.count, 'commit')}`"
          data-week
        >
          <span v-if="i === peakAt" :class="styles.peak" data-peak>{{ w.count }}</span>
          <span
            v-if="w.count"
            :class="styles.bar"
            :style="{ height: `${(w.count / peak) * 100}%` }"
          />
        </div>
      </div>
      <div :class="styles.axis" aria-hidden="true">
        <span>{{ formatDate(bars[0]!.start) }}</span>
        <span>Now</span>
      </div>
      <details :class="styles.data">
        <summary :class="styles.toggle">Show as a table</summary>
        <table :class="styles.table">
          <thead>
            <tr>
              <th scope="col">Week from</th>
              <th scope="col" :class="styles.num">Commits</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="w in bars" :key="w.start">
              <th scope="row">{{ formatDate(w.start) }}</th>
              <td :class="styles.num">{{ w.count }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </template>
  </section>
</template>
