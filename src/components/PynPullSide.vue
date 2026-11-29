<script setup lang="ts">
import { computed } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynIcon from './PynIcon.vue'
import PynMenu from './PynMenu.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynPullSide.module.scss'
import { REVIEW_ICON, reviewerRows } from '../state/review.state'
import type { PullRequest } from '../types/pull-request.types'

const props = defineProps<{
  pull: PullRequest
  /** Shows Close pull request (open) or Reopen (closed); both emit. */
  canManage?: boolean
  /** Adds the reviewer menu to an open pull request. */
  canRequestReviewers?: boolean
  /** People who may be asked to review: those with checkin, not the author. */
  reviewerCandidates?: string[]
  reviewersBusy?: boolean
  reviewersError?: string
}>()
const emit = defineEmits<{
  close: []
  reopen: []
  requestReviewer: [user: string]
  removeReviewer: [user: string]
}>()

const UNSUPPORTED = computed(() => [
  ...(props.pull.reviews ? [] : ['Reviewers']),
  'Assignees',
  'Labels',
  'Milestone',
])
const rows = computed(() => reviewerRows(props.pull.reviews))
const requested = computed(
  () => new Set(props.pull.reviews?.requested_reviewers.map((r) => r.reviewer.user) ?? []),
)
const menu = computed(() => {
  const people = [...new Set([...requested.value, ...(props.reviewerCandidates ?? [])])].sort()
  if (!people.length) return [{ id: '', label: 'Nobody else can review here', note: true }]
  return people.map((u) => ({ id: u, label: u, checked: requested.value.has(u) }))
})
function toggle(user: string) {
  if (!user) return
  if (requested.value.has(user)) emit('removeReviewer', user)
  else emit('requestReviewer', user)
}
const ROW_ICON = { ...REVIEW_ICON, requested: 'circle' }
const ROW_LABEL = {
  requested: 'Awaiting review',
  comment: 'Commented',
  approve: 'Approved',
  request_changes: 'Requested changes',
}
</script>

<template>
  <div :class="styles.side">
    <section :class="styles.section" aria-labelledby="pull-activity">
      <h3 id="pull-activity" :class="styles.heading">Activity</h3>
      <dl :class="styles.counts">
        <div>
          <dt><PynIcon name="comment" />Comments</dt>
          <dd>{{ pull.comments }}</dd>
        </div>
        <div>
          <dt><PynIcon name="commit" />Commits</dt>
          <dd>{{ pull.commits }}</dd>
        </div>
      </dl>
    </section>
    <section v-if="pull.reviews" :class="styles.section" data-section="reviewers">
      <div :class="styles.headingRow">
        <h3 :class="styles.heading">Reviewers</h3>
        <PynMenu
          v-if="canRequestReviewers && pull.state === 'open'"
          :class="styles.gear"
          label="Request reviewers"
          :items="menu"
          align="end"
          fixed
          multi
          @select="toggle"
        >
          <PynIcon name="settings" />
        </PynMenu>
      </div>
      <ul v-if="rows.length" :class="styles.reviewers">
        <li
          v-for="r in rows"
          :key="r.reviewer.user"
          :data-reviewer="r.reviewer.user"
          :data-state="r.state"
        >
          <PynPerson :name="r.reviewer.user" :identity="r.reviewer" avatar size="sm" />
          <span :class="styles.state" :title="ROW_LABEL[r.state]"
            ><PynIcon :name="ROW_ICON[r.state]" /><span :class="styles.hidden">{{
              ROW_LABEL[r.state]
            }}</span></span
          >
        </li>
      </ul>
      <p v-else :class="styles.none">No reviews</p>
      <p v-if="reviewersBusy" :class="styles.none" aria-live="polite">Updating…</p>
      <p v-if="reviewersError" :class="styles.error" role="alert">{{ reviewersError }}</p>
    </section>
    <section
      v-for="title in UNSUPPORTED"
      :key="title"
      :class="styles.section"
      :data-section="title.toLowerCase()"
    >
      <h3 :class="styles.heading">{{ title }}</h3>
      <PynEmptyState inline kind="unsupported" description="" :heading-level="4" />
    </section>
    <section :class="styles.section" data-section="participants">
      <h3 :class="styles.heading">
        {{ pull.participants?.length ?? 0 }}
        {{ pull.participants?.length === 1 ? 'participant' : 'participants' }}
      </h3>
      <ul v-if="pull.participants?.length" :class="styles.people">
        <li v-for="p in pull.participants" :key="p.user">
          <PynAvatar :username="p.user" :name="p.display_name" :src="p.avatar_url" size="sm" />
        </li>
      </ul>
      <p v-else :class="styles.none">No participants</p>
    </section>
    <section v-if="canManage && pull.state !== 'merged'" :class="styles.section">
      <button
        v-if="pull.state === 'open'"
        type="button"
        :class="styles.danger"
        data-close
        @click="emit('close')"
      >
        <PynIcon name="pull-closed" />Close pull request
      </button>
      <button v-else type="button" :class="styles.action" data-reopen @click="emit('reopen')">
        <PynIcon name="pull-request" />Reopen pull request
      </button>
    </section>
  </div>
</template>
