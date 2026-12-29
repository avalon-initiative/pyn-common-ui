<script setup lang="ts">
import { computed } from 'vue'
import I18nT from './PynI18nT.vue'
import PynIcon from './PynIcon.vue'
import PynLabelChip from './PynLabelChip.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynMarkdown from './PynMarkdown.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynIssueTimeline.module.scss'
import { useT } from '../state/i18n.state'
import { isInternal, isIssueComment, shownTimeline } from '../state/issue.state'
import { formatAgo } from '../utils/ago'
import { gapInCommentOrder, inCommentOrder } from '../utils/comment-order'
import { formatDateTime } from '../utils/datetime'
import type { IssueEvent, IssueTimelineEntry } from '../types/issue.types'
import type { CommentOrder } from '../types/pull-request.types'

const props = defineProps<{
  /** Comments and events, oldest first; `order` decides how they show. */
  entries: IssueTimelineEntry[]
  owner: string
  name: string
  now?: Date
  order?: CommentOrder
  /** Keeps the first entry (the description) on top in either order. */
  pinFirst?: boolean
  /** Comments with an edit button, which emits `edit` with the id. */
  editableIds?: string[]
  /** The comment whose body the `editor` slot replaces. */
  editingId?: string | null
  /** Entries are missing at `moreAt`; shows "Load more" there, which emits `more`. */
  hasMore?: boolean
  /** The missing entries go before `entries[moreAt]`; defaults to the end. */
  moreAt?: number
  hiddenCount?: number
  busy?: boolean
}>()
const emit = defineEmits<{ edit: [id: string]; more: [] }>()

// `null` marks where the missing entries go.
const rows = computed<(IssueTimelineEntry | null)[]>(() => {
  const pinned = props.pinFirst ? 1 : 0
  const { shown, moreAt } = shownTimeline(props.entries, props.moreAt)
  const list: (IssueTimelineEntry | null)[] = inCommentOrder(shown, props.order, pinned)
  if (props.hasMore)
    list.splice(gapInCommentOrder(shown.length, moreAt, props.order, pinned), 0, null)
  return list
})
const { t } = useT()
const ago = (at: string) => formatAgo(at, props.now ?? new Date())
const moreLabel = computed(() =>
  props.hiddenCount
    ? t('issueTimeline.loadCount', { count: props.hiddenCount })
    : t('issueTimeline.load'),
)
function eventIcon(e: IssueEvent) {
  if (e.kind === 'labeled') return 'tag'
  if (e.kind === 'assigned') return 'user'
  if (e.kind === 'retitled') return 'edit'
  if (e.kind === 'reopened') return 'issue'
  return e.reason === 'not_planned' ? 'issue-skipped' : 'check-circle'
}
</script>

<template>
  <ol
    :class="styles.timeline"
    :aria-label="t('issueTimeline.label')"
    :data-order="order ?? 'oldest_first'"
  >
    <template v-for="(e, i) in rows" :key="e?.id ?? 'more'">
      <li v-if="!e" :class="styles.gap" data-kind="more">
        <PynLoadMore :busy="busy" :label="moreLabel" @more="emit('more')" />
      </li>
      <li v-else-if="isIssueComment(e)" data-kind="comment">
        <article :class="[styles.comment, isInternal(e) && styles.team]">
          <header :class="styles.head">
            <span :class="styles.who">
              <I18nT keypath="issueTimeline.commented">
                <template #user
                  ><strong><PynPerson :name="e.author.user" :identity="e.author" /></strong
                ></template>
                <template #ago>{{ ago(e.createdAt) }}</template>
              </I18nT>
              <span v-if="e.editedAt" :title="formatDateTime(e.editedAt)" data-edited
                >· {{ t('issueTimeline.edited') }}</span
              >
              <span
                v-if="isInternal(e)"
                :class="styles.internal"
                :title="t('issueList.internalHint')"
                data-internal
                >{{ t('issueList.internal') }}</span
              >
            </span>
            <button
              v-if="editableIds?.includes(e.id) && editingId !== e.id"
              type="button"
              :class="styles.edit"
              :aria-label="t('issueTimeline.edit')"
              :title="t('issueTimeline.edit')"
              data-edit
              @click="emit('edit', e.id)"
            >
              <PynIcon name="edit" />
            </button>
          </header>
          <div :class="styles.body">
            <slot v-if="editingId === e.id" name="editor" :comment="e" />
            <PynMarkdown v-else-if="e.body.trim()" :source="e.body" :owner="owner" :name="name" />
            <p v-else :class="styles.none">{{ t('issueTimeline.none') }}</p>
          </div>
        </article>
      </li>
      <li v-else :data-kind="e.kind">
        <p :class="styles.event" :data-reason="e.reason ?? undefined">
          <PynIcon :name="eventIcon(e)" :class="styles.mark" />
          <span :class="styles.who">
            <I18nT v-if="e.kind === 'labeled'" keypath="issueTimeline.labeled">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
              <template #label
                ><PynLabelChip
                  :name="e.label!.name"
                  :color="e.label!.color"
                  :description="e.label!.description"
              /></template>
            </I18nT>
            <I18nT
              v-else-if="e.kind === 'assigned' && e.assignee?.user === e.actor.user"
              keypath="issueTimeline.selfAssigned"
            >
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
            </I18nT>
            <I18nT v-else-if="e.kind === 'assigned'" keypath="issueTimeline.assigned">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
              <template #assignee
                ><strong><PynPerson :name="e.assignee!.user" :identity="e.assignee" /></strong
              ></template>
            </I18nT>
            <I18nT v-else-if="e.kind === 'retitled'" keypath="issueTimeline.retitled">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
              <template #from
                ><del :class="styles.from">{{ e.from }}</del></template
              >
              <template #to
                ><strong>{{ e.to }}</strong></template
              >
            </I18nT>
            <I18nT v-else-if="e.kind === 'reopened'" keypath="issueTimeline.reopened">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
            </I18nT>
            <I18nT v-else-if="e.reason === 'completed'" keypath="issueTimeline.completed">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
            </I18nT>
            <I18nT v-else-if="e.reason === 'not_planned'" keypath="issueTimeline.notPlanned">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
            </I18nT>
            <I18nT v-else keypath="issueTimeline.closed">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
            </I18nT>
          </span>
        </p>
      </li>
      <li v-if="i === 0 && $slots.pinned"><slot name="pinned" /></li>
    </template>
  </ol>
</template>
