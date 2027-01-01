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
import { isInternal, isIssueComment, issueTypeName, shownTimeline } from '../state/issue.state'
import { formatAgo } from '../utils/ago'
import { gapInCommentOrder, inCommentOrder } from '../utils/comment-order'
import { formatDateTime } from '../utils/datetime'
import type { IssueEvent, IssueTimelineEntry } from '../types/issue.types'
import type { CommentOrder } from '../types/pull-request.types'
import type { MessageKey } from '../types/i18n.types'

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
  /** Comments with a delete button, which emits `delete` with the id. */
  deletableIds?: string[]
  /** The comment whose body the `editor` slot replaces. */
  editingId?: string | null
  /** Entries are missing at `moreAt`; shows "Load more" there, which emits `more`. */
  hasMore?: boolean
  /** The missing entries go before `entries[moreAt]`; defaults to the end. */
  moreAt?: number
  hiddenCount?: number
  busy?: boolean
}>()
const emit = defineEmits<{ edit: [id: string]; delete: [id: string]; more: [] }>()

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
const ICONS: Record<string, string> = {
  labeled: 'tag',
  unlabeled: 'tag',
  assigned: 'user',
  unassigned: 'user',
  team_assigned: 'users',
  team_unassigned: 'users',
  retitled: 'edit',
  retyped: 'edit',
  body_edited: 'edit',
  visibility_changed: 'lock',
  milestoned: 'milestone',
  demilestoned: 'milestone',
  comment_deleted: 'trash',
  reopened: 'issue',
}
function eventIcon(e: IssueEvent) {
  const skipped = e.reason === 'not_planned' || e.reason === 'duplicate'
  return ICONS[e.kind] ?? (skipped ? 'issue-skipped' : 'check-circle')
}
function line(e: IssueEvent): MessageKey {
  const own = e.assignee?.user === e.actor.user
  switch (e.kind) {
    case 'labeled':
      return 'issueTimeline.labeled'
    case 'unlabeled':
      return 'issueTimeline.unlabeled'
    case 'assigned':
      return own ? 'issueTimeline.selfAssigned' : 'issueTimeline.assigned'
    case 'unassigned':
      return own ? 'issueTimeline.selfUnassigned' : 'issueTimeline.unassigned'
    case 'team_assigned':
      return 'issueTimeline.teamAssigned'
    case 'team_unassigned':
      return 'issueTimeline.teamUnassigned'
    case 'retitled':
      return 'issueTimeline.retitled'
    case 'retyped':
      return 'issueTimeline.retyped'
    case 'visibility_changed':
      return e.to === 'public' ? 'issueTimeline.madePublic' : 'issueTimeline.madeInternal'
    case 'milestoned':
      return 'issueTimeline.milestoned'
    case 'demilestoned':
      return 'issueTimeline.demilestoned'
    case 'comment_deleted':
      return 'issueTimeline.commentDeleted'
    case 'body_edited':
      return 'issueTimeline.bodyEdited'
    case 'reopened':
      return 'issueTimeline.reopened'
  }
  if (e.reason === 'completed') return 'issueTimeline.completed'
  if (e.reason === 'not_planned') return 'issueTimeline.notPlanned'
  if (e.reason === 'duplicate') return 'issueTimeline.duplicate'
  return 'issueTimeline.closed'
}
const value = (e: IssueEvent, v: string) => (e.kind === 'retyped' ? issueTypeName(v, t) : v)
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
                ><PynIcon name="lock" />{{ t('issueList.internal') }}</span
              >
            </span>
            <span v-if="editingId !== e.id" :class="styles.tools">
              <button
                v-if="editableIds?.includes(e.id)"
                type="button"
                :class="styles.edit"
                :aria-label="t('issueTimeline.edit')"
                :title="t('issueTimeline.edit')"
                data-edit
                @click="emit('edit', e.id)"
              >
                <PynIcon name="edit" />
              </button>
              <button
                v-if="deletableIds?.includes(e.id)"
                type="button"
                :class="styles.edit"
                :aria-label="t('issueTimeline.delete')"
                :title="t('issueTimeline.delete')"
                data-delete-comment
                @click="emit('delete', e.id)"
              >
                <PynIcon name="trash" />
              </button>
            </span>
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
            <I18nT :keypath="line(e)">
              <template #user
                ><strong><PynPerson :name="e.actor.user" :identity="e.actor" /></strong
              ></template>
              <template #ago>{{ ago(e.at) }}</template>
              <template #label
                ><PynLabelChip
                  v-if="e.label"
                  :name="e.label.name"
                  :color="e.label.color"
                  :description="e.label.description"
              /></template>
              <template #assignee
                ><strong v-if="e.assignee"
                  ><PynPerson :name="e.assignee.user" :identity="e.assignee" /></strong
              ></template>
              <template #team
                ><strong>{{ e.kind === 'team_assigned' ? e.to : e.from }}</strong></template
              >
              <template #from
                ><del v-if="e.kind === 'retitled'" :class="styles.from">{{ e.from }}</del
                ><strong v-else-if="e.from != null">{{ value(e, e.from) }}</strong></template
              >
              <template #to
                ><strong v-if="e.to != null">{{ value(e, e.to) }}</strong></template
              >
            </I18nT>
            <span
              v-if="e.visibility && isInternal({ visibility: e.visibility })"
              :class="styles.internal"
              :title="t('issueList.internalHint')"
              data-internal
              ><PynIcon name="lock" />{{ t('issueList.internal') }}</span
            >
          </span>
        </p>
      </li>
      <li v-if="i === 0 && $slots.pinned"><slot name="pinned" /></li>
    </template>
  </ol>
</template>
