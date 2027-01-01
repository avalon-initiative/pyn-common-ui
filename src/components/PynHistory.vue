<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, onBeforeUnmount, onUpdated, ref, watch } from 'vue'
import PynLoadMore from './PynLoadMore.vue'
import PynBranchPicker from './PynBranchPicker.vue'
import PynChangedFiles from './PynChangedFiles.vue'
import PynCommitMessage from './PynCommitMessage.vue'
import PynRefText from './PynRefText.vue'
import PynCopyButton from './PynCopyButton.vue'
import PynDialog from './PynDialog.vue'
import PynIcon from './PynIcon.vue'
import PynPerson from './PynPerson.vue'
import PynRestoreAction from './PynRestoreAction.vue'
import PynSignatureBadge from './PynSignatureBadge.vue'
import styles from '../styles/PynHistory.module.scss'
import { formatAgo } from '../utils/ago'
import { commitBody, commitSubject } from '../utils/commit-message'
import { copyText } from '../utils/copy'
import { formatDateTime } from '../utils/datetime'
import { pickerBranch } from '../state/branch-picker.state'
import { useT } from '../state/i18n.state'
import {
  FILTER_DEBOUNCE_MS,
  HISTORY_RANGES,
  exclusivePaths,
  groupByCommit,
  groupByDay,
  revisionLabel,
  shortHash,
} from '../state/history.state'
import type { CommitGroup, HistoryRange } from '../state/history.state'
import type { BranchOption } from '../types/branch.types'
import type { RefKind, TagOption } from '../types/tag.types'
import type { LockInfo } from '../types/lock.types'
import type { Revision } from '../types/repo.types'

const props = defineProps<{
  revisions: Revision[]
  filter?: string
  path?: string
  hasMore?: boolean
  /** Total files per commit hash, from a server that never splits a commit across pages and may list only some. */
  fileCounts?: Record<string, number>
  loading?: boolean
  busy?: boolean
  error?: string
  /** Heading above the toolbar; omitted shows none. */
  title?: string
  /** Shows the branch picker when `branches` is given; without `branch` it shows the default branch. */
  branch?: string
  branches?: BranchOption[]
  branchesLoading?: boolean
  branchesError?: string
  branchesHref?: string
  /** Tags for the picker's Tags tab; omitted keeps the not-supported state there. */
  tags?: TagOption[]
  tagsLoading?: boolean
  tagsError?: string
  /** Where "View all tags" in the picker goes. */
  tagsHref?: string
  /** Whether the ref in view is a branch, a tag or a commit id; omitted is a branch. */
  currentKind?: RefKind
  /** Adds a New branch button beside the picker; it emits `newBranch`. */
  newBranchButton?: boolean
  /** Authors offered by the user filter; omitted hides it. */
  users?: string[]
  /** The chosen author; empty is everyone. */
  user?: string
  /** Shows the time range filter. */
  range?: HistoryRange
  /** Where a commit's browse link goes, given its first listed revision; omitted hides the link. */
  browseHref?: (rev: Revision) => string
  /** Where a commit's short hash links; omitted shows it as plain text. */
  commitHref?: (commit: string) => string
  /** Offers Restore this version on a revision when it returns true; omitted offers none. */
  restorable?: (rev: Revision) => boolean
  /** The lock on a revision's path, so an exclusive path says who holds it. */
  restoreLock?: (rev: Revision) => LockInfo | null | undefined
  /** The signed-in user, so their own lock reads as held by them. */
  me?: string
  /** A restore is running. */
  restoring?: boolean
  /** Why the last restore failed. */
  restoreError?: string
  /** The revision `restoreError` belongs to; defaults to the one last restored. */
  restoreErrorFor?: number
  now?: Date
}>()
const emit = defineEmits<{
  filter: [string]
  more: []
  clearPath: []
  selectBranch: [name: string, kind: RefKind]
  newBranch: []
  selectUser: [user: string]
  selectRange: [range: HistoryRange]
  copy: [commit: string]
  commit: [commit: string]
  restore: [rev: Revision]
}>()

// Native selects can match :focus-visible even after a pointer click.
const userPointer = ref(false)
const rangePointer = ref(false)
// Chromium also clicks the select after a keyboard choice. Only the label or its icon counts here.
const isLabelClick = (event: MouseEvent) => !(event.target instanceof HTMLSelectElement)
const typed = ref(props.filter ?? '')
const pickerName = computed(() => pickerBranch(props.branch, props.branches ?? []))
const copied = ref<string | null>(null)
const days = computed(() => groupByDay(groupByCommit(props.revisions)))
const exclusive = computed(() => exclusivePaths(props.revisions))
// Without a commit hash the revision number is the only id left.
const showRev = (rev: Revision) => rev.id != null && (!rev.commit || exclusive.value.has(rev.path))
const head = (c: CommitGroup) => c.revisions[0]!
let timer: ReturnType<typeof setTimeout> | undefined
let copyTimer: ReturnType<typeof setTimeout> | undefined

watch(typed, (v) => {
  clearTimeout(timer)
  timer = setTimeout(() => emit('filter', v.trim()), FILTER_DEBOUNCE_MS)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(copyTimer)
})

async function copy(commit: string) {
  if (!(await copyText(commit))) return
  copied.value = commit
  emit('copy', commit)
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => (copied.value = null), 2000)
}

const tried = ref<string>()
const restoreKey = (rev: Revision) => `${rev.id}:${rev.commit}:${rev.path}`
const failed = (rev: Revision) =>
  props.restoreErrorFor === undefined
    ? restoreKey(rev) === tried.value
    : rev.id === props.restoreErrorFor
const triedRestore = (rev: Revision) => {
  tried.value = restoreKey(rev)
  emit('restore', rev)
}
const restoreProps = (rev: Revision) => ({
  path: rev.path,
  mode: rev.mode,
  lock: props.restoreLock?.(rev),
  me: props.me,
  now: props.now,
  version: rev.commit ? shortHash(rev.commit) : revisionLabel(rev),
  busy: props.restoring,
  error: failed(rev) ? props.restoreError : undefined,
})

const pick = (e: Event) => (e.target as HTMLSelectElement).value

const { t, n } = useT()
const commits = computed(() => days.value.flatMap((d) => d.items))
const totalFiles = (c: CommitGroup) => (c.commit ? props.fileCounts?.[c.commit] : undefined)
const capped = (c: CommitGroup) => (totalFiles(c) ?? 0) > c.revisions.length
// Without a total, pages may split commits, so the last one loaded may be incomplete.
const partial = (c: CommitGroup) =>
  totalFiles(c) === undefined && !!props.hasMore && c === commits.value[commits.value.length - 1]
const version = (c: CommitGroup) => (c.commit ? shortHash(c.commit) : revisionLabel(head(c)))
function summary(c: CommitGroup) {
  const count = totalFiles(c) ?? c.revisions.length
  // Unlisted files may be exclusive or restored too, so a capped commit gives neither number.
  const listed = capped(c) ? [] : c.revisions
  const locked = listed.filter((r) => r.mode === 'exclusive').length
  const restored = listed.filter((r) => r.restored_from != null).length
  return [
    partial(c)
      ? t('history.filesAtLeast', { count: n(count) })
      : t('history.files', { count: n(count) }, count),
    locked ? t('history.exclusive', { count: n(locked) }) : '',
    restored ? t('history.restored', { count: n(restored) }) : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

const root = ref<HTMLElement>()
const filesOpen = ref(false)
const filesKey = ref('')
const files = computed(() => commits.value.find((c) => c.key === filesKey.value))
function showFiles(c: CommitGroup, event: MouseEvent) {
  // Safari does not focus a clicked button, and the dialog returns focus to the focused element.
  ;(event.currentTarget as HTMLElement).focus()
  filesKey.value = c.key
  filesOpen.value = true
}
watch(files, async (c) => {
  if (c || !filesOpen.value) return
  filesOpen.value = false
  await nextTick()
  await nextTick()
  if (document.activeElement === document.body) root.value?.focus()
})
// A Restore button that goes away must not drop focus out of the dialog, where Escape is heard.
const filesBody = ref<HTMLElement>()
onUpdated(() => {
  if (filesOpen.value && document.activeElement === document.body) filesBody.value?.focus()
})
</script>

<template>
  <section ref="root" :class="styles.page" tabindex="-1">
    <h2 v-if="title" :class="styles.title">{{ title }}</h2>
    <div v-if="(pickerName && branches) || users || range" :class="styles.toolbar">
      <PynBranchPicker
        v-if="pickerName && branches"
        :branches="branches"
        :current="pickerName"
        :loading="branchesLoading"
        :error="branchesError"
        :all-href="branchesHref"
        :tags="tags"
        :tags-loading="tagsLoading"
        :tags-error="tagsError"
        :tags-href="tagsHref"
        :current-kind="currentKind"
        :new-branch-button="newBranchButton"
        :now="now"
        @select="(name, kind) => emit('selectBranch', name, kind)"
        @new-branch="emit('newBranch')"
      />
      <span :class="styles.filters">
        <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- the label only tracks clicks for focus styling. The native select handles keyboard input. -->
        <label v-if="users" :class="styles.select" @click="userPointer ||= isLabelClick($event)">
          <PynIcon name="users" :class="styles.selectIcon" />
          <select
            :value="user ?? ''"
            aria-label="Filter by user"
            :data-pointer="userPointer || undefined"
            @pointerdown="userPointer = true"
            @blur="userPointer = false"
            @keydown="userPointer = false"
            @change="emit('selectUser', pick($event))"
          >
            <option value="">All users</option>
            <option v-for="u in users" :key="u" :value="u">{{ u }}</option>
          </select>
        </label>
        <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- the label only tracks clicks for focus styling. The native select handles keyboard input. -->
        <label v-if="range" :class="styles.select" @click="rangePointer ||= isLabelClick($event)">
          <PynIcon name="calendar" :class="styles.selectIcon" />
          <select
            :value="range"
            aria-label="Filter by time range"
            :data-pointer="rangePointer || undefined"
            @pointerdown="rangePointer = true"
            @blur="rangePointer = false"
            @keydown="rangePointer = false"
            @change="emit('selectRange', pick($event) as HistoryRange)"
          >
            <option v-for="r in HISTORY_RANGES" :key="r.value" :value="r.value">
              {{ r.label }}
            </option>
          </select>
        </label>
      </span>
    </div>
    <div v-if="path" :class="styles.scope">
      <span
        >History of <code :class="styles.path">{{ path }}</code></span
      >
      <button type="button" :class="styles.button" @click="emit('clearPath')">
        All repository history
      </button>
    </div>
    <div v-else :class="styles.search">
      <input
        v-model="typed"
        type="search"
        :class="styles.input"
        placeholder="Filter by path, e.g. *.ts"
        aria-label="Filter by path pattern"
        spellcheck="false"
      />
      <p :class="styles.hint">
        Glob over paths, for example <code>*.ts</code> or <code>Content/*.uasset</code>. A trailing
        <code>/</code> matches a folder.
      </p>
    </div>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <p v-if="loading && !revisions.length" :class="styles.empty">Loading history…</p>
    <div v-else-if="revisions.length" :class="styles.timeline">
      <section v-for="group in days" :key="group.day" :class="styles.day">
        <h3 :class="styles.dayTitle">
          <PynIcon name="commit" :class="styles.dayIcon" />Changes on {{ group.day }}
        </h3>
        <ul :class="styles.list">
          <li v-for="c in group.items" :key="c.key" :class="styles.item">
            <div :class="styles.main">
              <PynCommitMessage :message="head(c).message" />
              <div :class="styles.meta">
                <PynPerson
                  :name="head(c).author"
                  :current="head(c).author_current"
                  :identity="head(c).author_public"
                />
                authored
                <time :datetime="c.created_at" :title="formatDateTime(c.created_at)">{{
                  formatAgo(c.created_at, now ?? new Date())
                }}</time>
                <span v-if="path && head(c).restored_from != null" :class="styles.pill"
                  >restored from r{{ head(c).restored_from }}</span
                >
                <span v-if="!path" data-file-summary>{{ summary(c) }}</span>
              </div>
            </div>
            <div :class="styles.actions">
              <button
                v-if="!path"
                type="button"
                :class="styles.files"
                :aria-label="t('history.changedFilesIn', { version: version(c) })"
                aria-haspopup="dialog"
                data-changed-files
                @click="showFiles(c, $event)"
              >
                {{ t('history.changedFiles') }}
              </button>
              <PynSignatureBadge :verification="head(c).verification" :class="styles.signature" />
              <template v-if="c.commit">
                <a
                  v-if="commitHref"
                  :href="commitHref(c.commit)"
                  :class="[styles.hash, styles.hashLink]"
                  :title="`View commit ${c.commit}`"
                  @click="emit('commit', c.commit)"
                  >{{ shortHash(c.commit) }}</a
                >
                <code v-else :class="styles.hash" :title="c.commit">{{ shortHash(c.commit) }}</code>
                <button
                  type="button"
                  :class="styles.icon"
                  :aria-label="`Copy commit ${shortHash(c.commit)}`"
                  :title="copied === c.commit ? 'Copied' : 'Copy the full commit hash'"
                  @click="copy(c.commit)"
                >
                  <PynIcon :name="copied === c.commit ? 'check' : 'copy'" />
                </button>
              </template>
              <code
                v-if="path && showRev(head(c))"
                :class="styles.rev"
                :title="`Revision ${head(c).id}`"
                >r{{ head(c).id }}</code
              >
              <PynRestoreAction
                v-if="path && restorable?.(head(c))"
                :class="styles.restore"
                v-bind="restoreProps(head(c))"
                @restore="triedRestore(head(c))"
              />
              <a
                v-if="browseHref"
                :href="browseHref(head(c))"
                :class="styles.icon"
                :aria-label="`Browse the repository at ${c.commit ? shortHash(c.commit) : revisionLabel(head(c))}`"
                title="Browse the repository at this commit"
              >
                <PynIcon name="code" />
              </a>
            </div>
          </li>
        </ul>
      </section>
    </div>
    <p v-else-if="!error" :class="styles.empty">
      {{ path ? `No revisions of ${path}.` : filter ? 'No revisions match.' : 'No revisions yet.' }}
    </p>
    <PynLoadMore v-if="hasMore" :busy="busy" @more="emit('more')" />
    <PynDialog
      v-if="!path"
      :open="filesOpen"
      :title="t('history.changedFiles')"
      size="lg"
      @close="filesOpen = false"
    >
      <div v-if="files" ref="filesBody" :class="styles.details" tabindex="-1">
        <div :class="styles.commit">
          <p :class="styles.subject">
            <PynRefText :text="commitSubject(head(files).message) || t('commitMessage.none')" />
          </p>
          <pre v-if="commitBody(head(files).message)" :class="styles.body" data-selectable>
<PynRefText :text="commitBody(head(files).message)" /></pre>
          <div :class="styles.meta">
            <PynPerson
              :name="head(files).author"
              :current="head(files).author_current"
              :identity="head(files).author_public"
            />
            {{ t('history.authored') }}
            <time :datetime="files.created_at">{{ formatDateTime(files.created_at) }}</time>
            <PynSignatureBadge :verification="head(files).verification" />
          </div>
          <div v-if="files.commit" :class="styles.meta">
            <code :class="styles.fullHash" data-selectable>{{ files.commit }}</code>
            <PynCopyButton
              :text="files.commit"
              :name="t('history.copyCommit', { version: version(files) })"
              @result="$event && emit('copy', files.commit!)"
            />
            <a
              v-if="commitHref"
              :href="commitHref(files.commit)"
              :class="styles.commitLink"
              @click="emit('commit', files.commit!)"
              >{{ t('history.viewCommit') }}</a
            >
          </div>
        </div>
        <PynChangedFiles
          :key="files.key"
          :revisions="files.revisions"
          :show-revision="showRev"
          :has-more="partial(files)"
          :total="totalFiles(files)"
          :busy="busy"
          :error="error"
          @more="emit('more')"
        >
          <template #action="{ rev }">
            <PynRestoreAction
              v-if="restorable?.(rev)"
              :class="styles.restore"
              v-bind="restoreProps(rev)"
              @restore="triedRestore(rev)"
            />
          </template>
        </PynChangedFiles>
      </div>
    </PynDialog>
  </section>
</template>
