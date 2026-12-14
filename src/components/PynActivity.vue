<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynActivity.module.scss'
import { formatDateTime } from '../utils/datetime'
import { formatAgo } from '../utils/ago'
import { ACTIVITY_LIMIT, activityAction, groupCheckins } from '../state/tree.state'
import { initials } from '../state/profile.state'
import type { ActivityEntry } from '../types/tree.types'

const props = withDefaults(
  defineProps<{
    entries: ActivityEntry[]
    /** Most entries listed, never more than `ACTIVITY_LIMIT`. */
    max?: number
    now?: Date
    /** Where "View all" goes; the link is omitted without it. */
    href?: string
  }>(),
  { max: ACTIVITY_LIMIT },
)
const shown = computed(() =>
  groupCheckins(props.entries).slice(0, Math.min(ACTIVITY_LIMIT, Math.max(0, props.max))),
)
</script>

<template>
  <section :class="styles.card" aria-labelledby="activity-title">
    <div :class="styles.head">
      <h2 id="activity-title" :class="styles.title">Recent activity</h2>
      <a v-if="href" :href="href" :class="styles.more">View all</a>
    </div>
    <ul v-if="entries.length" :class="styles.list">
      <li v-for="{ entry: e, revisions } in shown" :key="e.id" :class="styles.item">
        <template v-if="e.actor">
          <PynAvatar
            v-if="e.actor_public"
            :username="e.actor_current || e.actor"
            :name="e.actor_public.display_name"
            :src="e.actor_public.avatar_url"
            size="sm"
          />
          <span v-else :class="styles.avatar" aria-hidden="true" data-initials>{{
            initials(e.actor)
          }}</span>
        </template>
        <div>
          <p :class="styles.text">
            <strong v-if="e.actor"
              ><PynPerson
                :name="e.actor"
                :current="e.actor_current"
                :identity="e.actor_public"
                :avatar="false"
            /></strong>
            {{ activityAction(e) }}
            <span v-if="e.path" :class="styles.path">{{ e.path }}</span>
            <span v-if="revisions > 1">({{ revisions }} revisions)</span>
          </p>
          <time :class="styles.time" :datetime="e.at" :title="formatDateTime(e.at)">{{
            formatAgo(e.at, now ?? new Date())
          }}</time>
        </div>
      </li>
    </ul>
    <p v-else :class="styles.empty">No activity yet.</p>
  </section>
</template>
