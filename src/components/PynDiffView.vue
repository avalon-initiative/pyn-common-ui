<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynDiffFile from './PynDiffFile.vue'
import PynDiffPending from './PynDiffPending.vue'
import PynDiffThread from './PynDiffThread.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynFileTree from './PynFileTree.vue'
import PynIcon from './PynIcon.vue'
import PynLoading from './PynLoading.vue'
import styles from '../styles/PynDiffView.module.scss'
import {
  deferredPaths,
  diffAnchor,
  diffTotals,
  diffTreeEntries,
  filterDiffFiles,
  viewedText,
} from '../state/diff.state'
import { mayResolve, threadAnchor, unlisted } from '../state/review.state'
import { useT } from '../state/i18n.state'
import { useThreadTarget } from '../state/thread-target.state'
import type { DiffExpand, DiffFile, DiffLayout, DiffLineRef } from '../types/diff.types'
import type { DiffDiscussion, PullLineComment } from '../types/pull-request.types'

const props = defineProps<{
  files: DiffFile[]
  /** Paths marked viewed; a viewed file collapses. Without it the counter and the Viewed checkboxes are left out. */
  viewed?: string[]
  me?: string
  now?: Date
  loading?: boolean
  error?: string
  /** Line comment threads, pending comments and the open forms; see `PynDiffFile`. */
  discussion?: DiffDiscussion
}>()
const layout = defineModel<DiffLayout>('layout', { default: 'unified' })
const filter = defineModel<string>('filter', { default: '' })
const emit = defineEmits<{
  'update:viewed': [paths: string[]]
  expand: [DiffExpand]
  compose: [line: DiffLineRef | null]
  replyTo: [thread: number | null]
  comment: [PullLineComment]
  pend: [PullLineComment]
  discard: [PullLineComment]
  reply: [{ thread: number; body: string }]
  resolve: [thread: number]
  unresolve: [thread: number]
  draft: [body: string]
  replyDraft: [body: string]
}>()

const { t } = useT()
const localReply = ref('')
function setReply(v: string) {
  localReply.value = v
  emit('replyDraft', v)
}

watch(
  () => props.discussion?.replying,
  () => (localReply.value = ''),
)

const elsewhere = computed(() => unlisted(props.files, props.discussion))

const narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 40rem)').matches
const treeShut = ref(narrow)
const collapsed = ref<string[]>([])
const closedFolders = ref<string[]>([])
// Files opened by hand or for a linked thread, which stay open though marked viewed.
const reopened = ref<string[]>([])

const shown = computed(() => filterDiffFiles(props.files, filter.value))
const entries = computed(() => diffTreeEntries(shown.value))
const expanded = computed(() =>
  entries.value
    .filter((e) => e.kind === 'folder' && !closedFolders.value.includes(e.path))
    .map((e) => e.path),
)
const deferred = computed(() => deferredPaths(props.files))
const totals = computed(() => diffTotals(props.files))
const viewedCount = computed(() => props.files.filter((f) => props.viewed?.includes(f.path)).length)
const isViewed = (path: string) => props.viewed?.includes(path) ?? false
const isCollapsed = (path: string) =>
  !reopened.value.includes(path) && (collapsed.value.includes(path) || isViewed(path))

function setCollapsed(path: string, value: boolean) {
  const without = (list: string[]) => list.filter((p) => p !== path)
  collapsed.value = value ? [...without(collapsed.value), path] : without(collapsed.value)
  reopened.value = value ? without(reopened.value) : [...without(reopened.value), path]
}

function setViewed(path: string, value: boolean) {
  const rest = (props.viewed ?? []).filter((p) => p !== path)
  setCollapsed(path, value)
  if (!value) reopened.value = reopened.value.filter((p) => p !== path)
  emit('update:viewed', value ? [...rest, path] : rest)
}

// A linked thread is brought into view once, as soon as the diff and the threads are both there.
const target = useThreadTarget()
const linked = computed(() =>
  props.loading ? undefined : props.discussion?.threads?.find((th) => th.id === target.value),
)
let revealed: number | null = null
watch(target, () => (revealed = null))
watch(
  () => linked.value?.id,
  async (id) => {
    const path = linked.value?.path
    if (id == null || path == null || id === revealed) return
    revealed = id
    if (!shown.value.some((f) => f.path === path)) filter.value = ''
    setCollapsed(path, false)
    await nextTick()
    document.getElementById(threadAnchor(id))?.scrollIntoView?.({ block: 'center' })
  },
  { immediate: true, flush: 'post' },
)

function toggleFolder(path: string) {
  closedFolders.value = closedFolders.value.includes(path)
    ? closedFolders.value.filter((p) => p !== path)
    : [...closedFolders.value, path]
}
</script>

<template>
  <div :class="styles.view" :data-tree-shut="treeShut || undefined">
    <nav v-if="!treeShut" :class="styles.tree" :aria-label="t('diffView.files')">
      <label :class="styles.filter">
        <PynIcon name="search" :class="styles.icon" />
        <input
          v-model="filter"
          type="search"
          :class="styles.input"
          :placeholder="t('diffView.filter.placeholder')"
          :aria-label="t('diffView.filter.label')"
          autocomplete="off"
          spellcheck="false"
        />
      </label>
      <PynFileTree
        v-if="entries.length"
        owner=""
        name=""
        :entries="entries"
        :expanded="expanded"
        :hrefOf="(path) => `#${diffAnchor(path)}`"
        @toggle="toggleFolder"
      />
      <p v-else :class="styles.none">{{ t('diffView.noFiles') }}</p>
    </nav>
    <div :class="styles.main">
      <div :class="styles.bar">
        <button
          type="button"
          :class="styles.toggle"
          :aria-expanded="!treeShut"
          :aria-label="treeShut ? t('diffView.showTree') : t('diffView.hideTree')"
          :title="treeShut ? t('diffView.showTree') : t('diffView.hideTree')"
          @click="treeShut = !treeShut"
        >
          <PynIcon name="sidebar" />
        </button>
        <slot name="toolbar" />
        <span :class="styles.layout" role="group" :aria-label="t('diffView.layout')">
          <button
            type="button"
            :aria-pressed="layout === 'unified'"
            data-layout="unified"
            @click="layout = 'unified'"
          >
            <PynIcon name="rows" />{{ t('diffView.unified') }}
          </button>
          <button
            type="button"
            :aria-pressed="layout === 'split'"
            data-layout="split"
            @click="layout = 'split'"
          >
            <PynIcon name="columns" />{{ t('diffView.split') }}
          </button>
        </span>
        <span v-if="viewed" :class="styles.progress" data-viewed-count>{{
          viewedText(viewedCount, totals.files, t)
        }}</span>
      </div>
      <PynLoading v-if="loading" variant="block" />
      <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <PynEmptyState
        v-else-if="!files.length"
        kind="empty"
        icon="file-diff"
        :title="t('diffView.empty.title')"
        :description="t('diffView.empty.description')"
      />
      <PynEmptyState
        v-else-if="!shown.length"
        compact
        kind="empty"
        icon="search"
        :title="t('diffView.noMatches.title')"
        :description="t('diffView.noMatches.description')"
      />
      <div v-else :class="styles.files">
        <PynDiffFile
          v-for="f in shown"
          :key="f.path"
          :file="f"
          :layout="layout"
          :viewed="viewed ? isViewed(f.path) : undefined"
          :collapsed="isCollapsed(f.path)"
          :deferred="deferred.has(f.path)"
          :me="me"
          :now="now"
          :discussion="discussion"
          :target="target"
          @update:collapsed="setCollapsed(f.path, $event)"
          @update:viewed="setViewed(f.path, $event)"
          @expand="emit('expand', $event)"
          @compose="emit('compose', $event)"
          @reply-to="emit('replyTo', $event)"
          @comment="emit('comment', $event)"
          @pend="emit('pend', $event)"
          @discard="emit('discard', $event)"
          @reply="emit('reply', $event)"
          @resolve="emit('resolve', $event)"
          @unresolve="emit('unresolve', $event)"
          @draft="emit('draft', $event)"
          @reply-draft="emit('replyDraft', $event)"
        />
      </div>
      <section
        v-if="discussion && !loading && (elsewhere.threads.length || elsewhere.pending.length)"
        :class="styles.elsewhere"
        aria-labelledby="diff-elsewhere"
        data-elsewhere
      >
        <h3 id="diff-elsewhere" :class="styles.elsewhereTitle">
          {{ t('diffView.elsewhere') }}
        </h3>
        <PynDiffThread
          v-for="th in elsewhere.threads"
          :key="th.id"
          :thread="th"
          :targeted="th.id === target"
          :owner="discussion.owner"
          :name="discussion.name"
          :now="now"
          show-path
          :order="discussion.order"
          :can-reply="discussion.canReply"
          :can-resolve="mayResolve(th, discussion.me, discussion.canResolve, discussion.frozen)"
          :replying="discussion.replying === th.id"
          :draft="discussion.replying === th.id ? (discussion.replyDraft ?? localReply) : ''"
          :busy="discussion.busy"
          :error="
            discussion.replying === th.id || discussion.acting === th.id
              ? discussion.error
              : undefined
          "
          @update:replying="emit('replyTo', $event ? th.id : null)"
          @update:draft="setReply($event)"
          @reply="emit('reply', { thread: th.id, body: $event })"
          @resolve="emit('resolve', th.id)"
          @unresolve="emit('unresolve', th.id)"
        />
        <PynDiffPending
          v-for="(p, i) in elsewhere.pending"
          :key="`e${i}`"
          :comment="p"
          show-line
          @discard="emit('discard', p)"
        />
      </section>
    </div>
  </div>
</template>
