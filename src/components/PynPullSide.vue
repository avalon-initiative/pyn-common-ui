<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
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
  /** Shows Reopen on a closed pull request; closing lives under the comment box. */
  canManage?: boolean
  /** Adds the reviewer menu to an open pull request. */
  canRequestReviewers?: boolean
  /** People who may be asked to review: those with checkin, not the author. */
  reviewerCandidates?: string[]
  reviewersBusy?: boolean
  reviewersError?: string
  /** Adds a search box to the reviewer menu; `reviewerCandidates` then holds the matches. */
  reviewerSearchable?: boolean
  reviewerSearchBusy?: boolean
  reviewerSearchError?: string
  /** Adds Load more under the matches. */
  reviewerHasMore?: boolean
  reviewerLoadingMore?: boolean
}>()
const emit = defineEmits<{
  reopen: []
  requestReviewer: [user: string]
  removeReviewer: [user: string]
  /** The trimmed text, after a pause in typing; empty restores the unfiltered list. */
  searchReviewers: [query: string]
  moreReviewers: []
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
const query = ref('')
// Candidates arrive filtered; the people already asked are filtered here.
const asked = computed(() => {
  const q = props.reviewerSearchable ? query.value.trim().toLowerCase() : ''
  return (props.pull.reviews?.requested_reviewers ?? [])
    .map((r) => r.reviewer)
    .filter((r) => !q || [r.user, r.display_name].some((n) => n?.toLowerCase().includes(q)))
    .map((r) => r.user)
})
const people = computed(() =>
  [...new Set([...asked.value, ...(props.reviewerCandidates ?? [])])].sort(),
)
const menu = computed(() => {
  if (!people.value.length && !props.reviewerSearchable)
    return [{ id: '', label: 'Nobody else can review here', note: true }]
  return people.value.map((u) => ({ id: u, label: u, checked: requested.value.has(u) }))
})
const searchStatus = computed(() => {
  if (props.reviewerSearchBusy) return 'Searching…'
  if (props.reviewerSearchError) return ''
  const n = people.value.length
  if (n) return `${n} ${n === 1 ? 'person' : 'people'} listed`
  return query.value.trim() ? 'No matches' : 'Nobody else can review here'
})

const SEARCH_DEBOUNCE_MS = 250
let timer: ReturnType<typeof setTimeout> | undefined
let sent = ''
function search(q: string) {
  sent = q
  emit('searchReviewers', q)
}
function onQuery() {
  clearTimeout(timer)
  timer = setTimeout(() => search(query.value.trim()), SEARCH_DEBOUNCE_MS)
}
function onMenu(open: boolean) {
  if (open || !props.reviewerSearchable) return
  clearTimeout(timer)
  query.value = ''
  if (sent || props.reviewerSearchError) search('')
}
onBeforeUnmount(() => clearTimeout(timer))

const field = ref<HTMLInputElement | null>(null)
const more = ref<HTMLButtonElement | null>(null)
// Focus would drop to the page when the last page removes the button.
watch(
  () => props.reviewerHasMore,
  async (has) => {
    if (has || !more.value || document.activeElement !== more.value) return
    await nextTick()
    field.value?.focus()
  },
)
function loadMore() {
  if (!props.reviewerLoadingMore) emit('moreReviewers')
}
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
          :dialog="reviewerSearchable"
          @select="toggle"
          @toggle="onMenu"
        >
          <PynIcon name="settings" />
          <template v-if="reviewerSearchable" #header>
            <div :class="styles.search">
              <input
                ref="field"
                v-model="query"
                type="search"
                maxlength="64"
                autocomplete="off"
                :class="styles.input"
                placeholder="Search people…"
                aria-label="Search reviewers"
                @input="onQuery"
              />
              <p
                :class="people.length && !reviewerSearchBusy ? styles.hidden : styles.note"
                role="status"
              >
                {{ searchStatus }}
              </p>
              <p v-if="reviewerSearchError" :class="styles.error" role="alert">
                {{ reviewerSearchError }}
              </p>
            </div>
          </template>
          <template v-if="reviewerSearchable && reviewerHasMore" #footer>
            <button
              ref="more"
              type="button"
              :class="styles.action"
              :aria-disabled="reviewerLoadingMore || undefined"
              data-more-reviewers
              @click="loadMore"
            >
              {{ reviewerLoadingMore ? 'Loading…' : 'Load more' }}
            </button>
          </template>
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
    <section v-if="canManage && pull.state === 'closed'" :class="styles.section">
      <button type="button" :class="styles.action" data-reopen @click="emit('reopen')">
        <PynIcon name="pull-request" />Reopen pull request
      </button>
    </section>
  </div>
</template>
