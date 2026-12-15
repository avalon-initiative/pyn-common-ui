<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import PynButton from './PynButton.vue'
import PynCommentForm from './PynCommentForm.vue'
import PynDiffPending from './PynDiffPending.vue'
import PynDiffStat from './PynDiffStat.vue'
import PynDiffThread from './PynDiffThread.vue'
import PynIcon from './PynIcon.vue'
import PynLockBadge from './PynLockBadge.vue'
import PynModeChip from './PynModeChip.vue'
import styles from '../styles/PynDiffFile.module.scss'
import {
  DIFF_FILE_LINES,
  DIFF_MAX_LINES,
  diffAnchor,
  diffLineCount,
  markedLines,
  segments,
  splitRows,
} from '../state/diff.state'
import {
  lineKey,
  mayResolve,
  placePending,
  placeThreads,
  rowKeys,
  rowTarget,
} from '../state/review.state'
import { useT } from '../state/i18n.state'
import { copyText } from '../utils/copy'
import type {
  DiffExpand,
  DiffFile,
  DiffLayout,
  DiffLine,
  DiffLineRef,
  DiffSide,
  SplitRow,
} from '../types/diff.types'
import type { DiffDiscussion, PullLineComment, PullThread } from '../types/pull-request.types'

const props = withDefaults(
  defineProps<{
    file: DiffFile
    layout?: DiffLayout
    /** Shows the Viewed checkbox and collapses a viewed file; leave it out where the app does not track viewed files. */
    viewed?: boolean
    me?: string
    now?: Date
    /** Line comment threads, pending comments and the open forms. */
    discussion?: DiffDiscussion
    /** The linked thread, shown open even when resolved. */
    target?: number | null
    /** Waits for "Load diff" even under the per-file limit; a parent's line budget sets it. */
    deferred?: boolean
  }>(),
  { layout: 'unified', viewed: undefined },
)
const collapsed = defineModel<boolean>('collapsed', { default: false })
const emit = defineEmits<{
  'update:viewed': [value: boolean]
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
const d = computed(() => props.discussion)
const lineCount = computed(() => diffLineCount(props.file))
const tooLong = computed(() => lineCount.value > DIFF_MAX_LINES)
// Once rendered a file stays rendered, so expanding context never hides it.
const opened = ref(false)
const held = computed(
  () => tooLong.value || (!opened.value && (props.deferred || lineCount.value > DIFF_FILE_LINES)),
)
watch(
  held,
  (h) => {
    if (!h && lineCount.value) opened.value = true
  },
  { immediate: true },
)
const placed = computed(() => placeThreads(props.file, d.value?.threads ?? []))
const pending = computed(() => placePending(props.file, d.value?.pending))
const composingKey = computed(() => {
  const c = d.value?.composing
  return c && c.path === props.file.path ? lineKey(c.side, c.line) : ''
})
const shown = computed(() => new Set(hunks.value.flatMap((h) => h.items.flatMap((i) => i.keys))))
// A form on a line the diff no longer shows moves below the file, keeping its text.
const composingRest = computed(() => !!composingKey.value && !shown.value.has(composingKey.value))
// The text lives with the app when it passes `discussion.draft`, so a reload keeps it.
const localDraft = ref('')
const draft = computed({
  get: () => d.value?.draft ?? localDraft.value,
  set: (v: string) => {
    localDraft.value = v
    emit('draft', v)
  },
})
const localReply = ref('')
const replyDraft = computed({
  get: () => d.value?.replyDraft ?? localReply.value,
  set: (v: string) => {
    localReply.value = v
    emit('replyDraft', v)
  },
})
watch(
  () => d.value?.replying,
  () => (localReply.value = ''),
)
const root = ref<HTMLElement | null>(null)
const composer = ref<{ focus: () => void } | null>(null)
const setComposer = (el: unknown) => (composer.value = el as { focus: () => void } | null)
watch(composingKey, async (now, before) => {
  localDraft.value = ''
  await nextTick()
  if (now) composer.value?.focus()
  else if (before && (!document.activeElement || document.activeElement === document.body))
    root.value?.querySelector<HTMLElement>(`[data-add-comment][data-key="${before}"]`)?.focus()
})
const threadError = (th: PullThread) =>
  d.value && (d.value.replying === th.id || d.value.acting === th.id) ? d.value.error : undefined
const composerError = computed(() =>
  d.value?.replying == null && d.value?.acting == null ? d.value?.error : undefined,
)
const threadProps = (th: PullThread, showLine = false) => ({
  thread: th,
  targeted: th.id === props.target,
  owner: d.value!.owner,
  name: d.value!.name,
  now: props.now,
  showLine,
  canReply: d.value!.canReply,
  canResolve: mayResolve(th, d.value!.me, d.value!.canResolve, d.value!.frozen),
  replying: d.value!.replying === th.id,
  draft: d.value!.replying === th.id ? replyDraft.value : '',
  busy: d.value!.busy,
  error: threadError(th),
  order: d.value!.order,
})
const composerProps = computed(() => ({
  label: t('diffFile.composer.label'),
  placeholder: t('diffFile.composer.placeholder'),
  submitLabel: t('diffFile.composer.single'),
  altSubmitLabel: d.value?.pending?.length
    ? t('diffFile.composer.addReview')
    : t('diffFile.composer.startReview'),
  altOnEnter: !!d.value?.pending?.length,
  rows: 3,
  cancelable: true,
  busy: d.value?.busy,
  error: composerError.value,
}))

/** What shows under a row: its lines' threads and pending comments, and the open form. */
function extras(keys: string[]) {
  return {
    threads: keys.flatMap((k) => placed.value.at.get(k) ?? []),
    pending: keys.flatMap((k) => pending.value.at.get(k) ?? []),
    composing: !!composingKey.value && keys.includes(composingKey.value),
  }
}
const hasExtras = (x: ReturnType<typeof extras>) =>
  x.threads.length > 0 || x.pending.length > 0 || x.composing
const splitKeys = (row: SplitRow) => [
  ...(row.left?.oldNo ? [lineKey('left', row.left.oldNo)] : []),
  ...(row.right?.newNo ? [lineKey('right', row.right.newNo)] : []),
]
const sideTarget = (side: DiffSide, l: DiffLine | null) => {
  const n = side === 'left' ? l?.oldNo : l?.newNo
  return n ? { side, line: n } : null
}
const compose = (target: { side: DiffSide; line: number } | null) =>
  target && emit('compose', { path: props.file.path, ...target })
const lineComment = (body: string): PullLineComment | null => {
  const c = d.value?.composing
  return c ? { path: c.path, side: c.side, line: c.line, body } : null
}
function submitLine(kind: 'comment' | 'pend', body: string) {
  const c = lineComment(body)
  if (!c) return
  if (kind === 'comment') emit('comment', c)
  else emit('pend', c)
}

type Item = { keys: string[] } & (
  { split: SplitRow; line?: never } | { line: DiffLine; split?: never }
)
const hunks = computed(() =>
  (held.value ? [] : props.file.hunks).map((h) => {
    const lines = markedLines(h)
    const items: Item[] =
      props.layout === 'split'
        ? splitRows({ ...h, lines }).map((split) => ({ split, keys: splitKeys(split) }))
        : lines.map((line) => ({ line, keys: rowKeys(line) }))
    return { hunk: h, items }
  }),
)
// With the table held back, every thread and pending comment lists below the file.
const restThreads = computed(() => [
  ...(held.value ? [...placed.value.at.values()].flat() : []),
  ...placed.value.rest,
])
const restPending = computed(() => [
  ...(held.value ? [...pending.value.at.values()].flat() : []),
  ...pending.value.rest,
])
const status = computed(() => {
  const s = props.file.status
  if (s === 'added') return t('diffFile.status.added')
  if (s === 'deleted') return t('diffFile.status.deleted')
  if (s === 'renamed') return t('diffFile.status.renamed')
  return t('diffFile.status.modified')
})
const message = computed(() => {
  if (props.file.binary) return t('diffFile.message.binary')
  if (props.file.tooLarge) return t('diffFile.message.tooLarge')
  if (!props.file.hunks.length) return t('diffFile.message.noChanges')
  return ''
})
const lastHidden = computed(() => props.file.hunks.at(-1)?.hiddenAfter ?? 0)

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  copied.value = await copyText(props.file.path)
  clearTimeout(timer)
  if (copied.value) timer = setTimeout(() => (copied.value = false), 2000)
}
onBeforeUnmount(() => clearTimeout(timer))

const sign = (l: DiffLine) => (l.kind === 'add' ? '+' : l.kind === 'delete' ? '−' : ' ')
const expand = (
  hunk: number,
  direction: DiffExpand['direction'],
  position: DiffExpand['position'] = 'before',
) => emit('expand', { path: props.file.path, hunk, direction, position })
</script>

<template>
  <section
    :id="diffAnchor(file.path)"
    ref="root"
    :class="styles.file"
    :data-viewed="viewed || undefined"
    :data-collapsed="collapsed || undefined"
    :aria-label="file.path"
  >
    <header :class="styles.head">
      <button
        type="button"
        :class="styles.toggle"
        :aria-expanded="!collapsed"
        :aria-label="
          collapsed
            ? t('diffFile.expand', { path: file.path })
            : t('diffFile.collapse', { path: file.path })
        "
        @click="collapsed = !collapsed"
      >
        <PynIcon name="chevron" :class="[styles.chevron, collapsed && styles.shut]" />
      </button>
      <span :class="styles.path">
        <template v-if="file.oldPath && file.oldPath !== file.path"
          ><span :class="styles.old">{{ file.oldPath }}</span> &rarr;
        </template>
        <span data-path>{{ file.path }}</span>
      </span>
      <button
        type="button"
        :class="styles.icon"
        :aria-label="copied ? t('diffFile.copied') : t('diffFile.copyPath')"
        :title="copied ? t('diffFile.copied') : t('diffFile.copyPath')"
        @click="copy"
      >
        <PynIcon :name="copied ? 'check' : 'copy'" />
      </button>
      <span :class="styles.status" :data-status="file.status">{{ status }}</span>
      <span v-if="file.mode === 'exclusive'" :class="styles.lock" data-lock>
        <PynModeChip mode="exclusive" />
        <PynLockBadge :lock="file.lock" :me="me" :now="now" />
      </span>
      <span :class="styles.tools">
        <PynDiffStat :additions="file.additions" :deletions="file.deletions" />
        <label v-if="viewed !== undefined" :class="styles.viewed">
          <input
            type="checkbox"
            :checked="viewed"
            @change="emit('update:viewed', ($event.target as HTMLInputElement).checked)"
          />
          {{ t('diffFile.viewed') }}
        </label>
      </span>
    </header>
    <div v-if="!collapsed">
      <p v-if="message" :class="styles.message" data-message>{{ message }}</p>
      <div v-else-if="held" :class="styles.message" data-held>
        <p :class="styles.heldText">
          {{ tooLong ? t('diffFile.tooLong', lineCount) : t('diffFile.held', lineCount) }}
        </p>
        <PynButton
          v-if="!tooLong"
          variant="secondary"
          :label="t('diffFile.load')"
          :aria-label="t('diffFile.loadOf', { path: file.path })"
          @click="opened = true"
        />
      </div>
      <!-- eslint-disable-next-line vuejs-accessibility/no-noninteractive-tabindex -- a keyboard user scrolls wide lines -->
      <div v-else :class="styles.scroll" tabindex="0">
        <table :class="styles.diff" :data-layout="layout">
          <colgroup v-if="layout === 'split'">
            <col :class="styles.numCol" />
            <col />
            <col :class="styles.numCol" />
            <col />
          </colgroup>
          <colgroup v-else>
            <col :class="styles.numCol" />
            <col :class="styles.numCol" />
            <col />
          </colgroup>
          <tbody v-for="({ hunk, items }, i) in hunks" :key="i">
            <tr :class="styles.hunk" data-hunk>
              <td :class="styles.expand" :colspan="layout === 'split' ? 1 : 2">
                <template v-if="hunk.hiddenBefore">
                  <button
                    v-if="i > 0"
                    type="button"
                    :aria-label="t('diffFile.expandDown', hunk.hiddenBefore)"
                    data-expand="down"
                    @click="expand(i, 'down')"
                  >
                    <PynIcon name="arrow-down-line" />
                  </button>
                  <button
                    type="button"
                    :aria-label="t('diffFile.expandUp', hunk.hiddenBefore)"
                    data-expand="up"
                    @click="expand(i, 'up')"
                  >
                    <PynIcon name="arrow-up-line" />
                  </button>
                </template>
              </td>
              <td :class="styles.header" :colspan="layout === 'split' ? 3 : 1">
                {{ hunk.header }}
              </td>
            </tr>
            <template v-for="({ split: row, line, keys }, r) in items" :key="r">
              <tr v-if="row" :class="styles.row" data-row>
                <template v-for="side in ['left', 'right'] as const" :key="side">
                  <td
                    :class="[styles.num, row[side] && styles[row[side]!.kind]]"
                    :data-line="side === 'left' ? row.left?.oldNo : row.right?.newNo"
                  />
                  <td :class="[styles.code, row[side] ? styles[row[side]!.kind] : styles.blank]">
                    <template v-if="row[side]">
                      <button
                        v-if="discussion?.canComment && sideTarget(side, row[side])"
                        type="button"
                        :class="styles.addComment"
                        :aria-label="
                          t('diffFile.comment', {
                            side: side === 'left' ? t('diffFile.base') : t('diffFile.head'),
                            line: sideTarget(side, row[side])!.line,
                          })
                        "
                        data-add-comment
                        :data-key="lineKey(side, sideTarget(side, row[side])!.line)"
                        @click="compose(sideTarget(side, row[side]))"
                      >
                        <PynIcon name="plus" />
                      </button>
                      <span :class="styles.sign" aria-hidden="true">{{
                        sign(row[side]!)
                      }}</span><template
                        v-for="(seg, s) in segments(row[side]!.text, row[side]!.marks)"
                        :key="s"
                        ><mark v-if="seg.marked" :class="styles.mark">{{ seg.text }}</mark
                        ><template v-else>{{ seg.text }}</template></template
                      >
                    </template>
                  </td>
                </template>
              </tr>
              <tr v-else :class="styles.row" data-row>
                <td :class="[styles.num, styles[line!.kind]]" :data-line="line!.oldNo" />
                <td :class="[styles.num, styles[line!.kind]]" :data-line="line!.newNo" />
                <td :class="[styles.code, styles[line!.kind]]">
                  <button
                    v-if="discussion?.canComment && rowTarget(line!)"
                    type="button"
                    :class="styles.addComment"
                    :aria-label="
                      t('diffFile.comment', {
                        side:
                          rowTarget(line!)!.side === 'left'
                            ? t('diffFile.base')
                            : t('diffFile.head'),
                        line: rowTarget(line!)!.line,
                      })
                    "
                    data-add-comment
                    :data-key="lineKey(rowTarget(line!)!.side, rowTarget(line!)!.line)"
                    @click="compose(rowTarget(line!))"
                  >
                    <PynIcon name="plus" />
                  </button>
                  <span :class="styles.sign" aria-hidden="true">{{ sign(line!) }}</span><template
                    v-for="(seg, s) in segments(line!.text, line!.marks)"
                    :key="s"
                    ><mark v-if="seg.marked" :class="styles.mark">{{ seg.text }}</mark
                    ><template v-else>{{ seg.text }}</template></template
                  >
                </td>
              </tr>
              <template v-if="discussion && hasExtras(extras(keys))">
                <tr :class="styles.extras" data-thread-row>
                  <td :colspan="layout === 'split' ? 4 : 3">
                    <div :class="styles.threads">
                      <PynDiffThread
                        v-for="th in extras(keys).threads"
                        :key="th.id"
                        v-bind="threadProps(th)"
                        @update:replying="emit('replyTo', $event ? th.id : null)"
                        @update:draft="replyDraft = $event"
                        @reply="emit('reply', { thread: th.id, body: $event })"
                        @resolve="emit('resolve', th.id)"
                        @unresolve="emit('unresolve', th.id)"
                      />
                      <PynDiffPending
                        v-for="(p, i) in extras(keys).pending"
                        :key="`p${i}`"
                        :comment="p"
                        @discard="emit('discard', p)"
                      />
                      <PynCommentForm
                        v-if="extras(keys).composing"
                        :ref="setComposer"
                        v-model="draft"
                        :class="styles.composer"
                        v-bind="composerProps"
                        @submit="submitLine('comment', $event)"
                        @alt-submit="submitLine('pend', $event)"
                        @cancel="emit('compose', null)"
                      />
                    </div>
                  </td>
                </tr>
              </template>
            </template>
          </tbody>
          <tbody v-if="lastHidden">
            <tr :class="styles.hunk">
              <td :class="styles.expand" :colspan="layout === 'split' ? 1 : 2">
                <button
                  type="button"
                  :aria-label="t('diffFile.expandDown', lastHidden)"
                  data-expand="after"
                  @click="expand(hunks.length - 1, 'down', 'after')"
                >
                  <PynIcon name="arrow-down-line" />
                </button>
              </td>
              <td :class="styles.header" :colspan="layout === 'split' ? 3 : 1" />
            </tr>
          </tbody>
        </table>
      </div>
      <section
        v-if="discussion && (restThreads.length || restPending.length || composingRest)"
        :class="styles.rest"
        :aria-label="t('diffFile.rest')"
        data-rest
      >
        <PynDiffThread
          v-for="th in restThreads"
          :key="th.id"
          v-bind="threadProps(th, true)"
          @update:replying="emit('replyTo', $event ? th.id : null)"
          @update:draft="replyDraft = $event"
          @reply="emit('reply', { thread: th.id, body: $event })"
          @resolve="emit('resolve', th.id)"
          @unresolve="emit('unresolve', th.id)"
        />
        <PynDiffPending
          v-for="(p, i) in restPending"
          :key="`r${i}`"
          :comment="p"
          show-line
          @discard="emit('discard', p)"
        />
        <PynCommentForm
          v-if="composingRest"
          :ref="setComposer"
          v-model="draft"
          :class="styles.composer"
          v-bind="composerProps"
          @submit="submitLine('comment', $event)"
          @alt-submit="submitLine('pend', $event)"
          @cancel="emit('compose', null)"
        />
      </section>
    </div>
  </section>
</template>
