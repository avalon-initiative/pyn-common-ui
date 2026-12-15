<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, ref, watch } from 'vue'
import PynCommandBlock from './PynCommandBlock.vue'
import PynIcon from './PynIcon.vue'
import PynLockBadge from './PynLockBadge.vue'
import PynMenu from './PynMenu.vue'
import PynModeChip from './PynModeChip.vue'
import PynReasonForm from './PynReasonForm.vue'
import PynTextArea from './PynTextArea.vue'
import styles from '../styles/PynMergeBox.module.scss'
import {
  MERGE_METHODS,
  conflictCommands,
  hasUnknownMode,
  isBinarySharedConflict,
  isDraft,
  mergeBlockers,
  mergeStatus,
  pullLocksByOthers,
  segmentFill,
} from '../state/pull-request.state'
import { approvalCounts, approvalsText } from '../state/review.state'
import type { PullMergeMethod, PullRequest } from '../types/pull-request.types'

const props = withDefaults(
  defineProps<{
    pull: PullRequest
    /** The signed-in user; their own locks do not block the merge. */
    me?: string
    now?: Date
    /** Hides the merge button, for a viewer who may not merge. */
    canMerge?: boolean
    /** Offers "Ready for review" on a draft; defaults to `canMerge`. */
    canMarkReady?: boolean
    /** Offers Force unlock on each lock held by others, and Force unlock all when several are. */
    canForceUnlock?: boolean
    busy?: boolean
    error?: string
    unlockBusy?: boolean
    unlockError?: string
    /** The merge commit message the confirm step shows; the server's default when omitted. */
    mergeMessage?: string
    /** Lets the confirm step edit the message, which `merge` then carries. */
    messageEditable?: boolean
    /** Offers Delete branch on a merged pull request, and Restore branch once `branchDeleted`. */
    canDeleteBranch?: boolean
    /** The head branch is gone; the app sets it after `deleteBranch` and clears it after `restoreBranch`. */
    branchDeleted?: boolean
    branchBusy?: boolean
    branchError?: string
    /** Where the policy is edited, linked from the note on a binary file in a shared path. */
    policyHref?: string
  }>(),
  { canMerge: true, canMarkReady: undefined },
)
const method = defineModel<PullMergeMethod>('method', { default: 'allow' })
const emit = defineEmits<{
  merge: [method: PullMergeMethod, message?: string]
  deleteBranch: []
  restoreBranch: []
  ready: []
  forceUnlock: [{ path: string; reason: string }]
  forceUnlockAll: [{ paths: string[]; reason: string }]
}>()

const status = computed(() => mergeStatus(props.pull, props.me))
const blocked = computed(() => mergeBlockers(props.pull, props.me).length > 0)
const others = computed(() => pullLocksByOthers(props.pull.locks, props.me))
const draft = computed(() => isDraft(props.pull))
const canReady = computed(() => props.canMarkReady ?? props.canMerge)
/** The path whose reason form is open. */
const forcing = ref('')
const forcingAll = ref(false)
function startForce(path: string) {
  forcing.value = path
  forcingAll.value = false
}
function startForceAll() {
  forcing.value = ''
  forcingAll.value = true
}
function confirmForce(path: string, reason: string) {
  emit('forceUnlock', { path, reason })
  forcing.value = ''
}
function confirmForceAll(reason: string) {
  emit('forceUnlockAll', { paths: others.value.map((l) => l.path), reason })
  forcingAll.value = false
}
const open = computed(() => props.pull.state === 'open')
const merged = computed(() => props.pull.state === 'merged')
const confirming = ref(false)
const message = ref('')
const edited = ref(false)
const confirmForm = ref<HTMLFormElement>()
const mergeButton = ref<HTMLButtonElement>()
const confirmButton = ref<HTMLButtonElement>()
const messageField = ref<{ focus: () => void }>()
const statusTitle = ref<HTMLElement>()
/** A fast-forward writes no commit, so there is no message to confirm. */
const hasMessage = computed(() => method.value !== 'only')
async function toggleConfirm() {
  if (confirming.value) return cancelConfirm()
  message.value = props.mergeMessage ?? ''
  edited.value = false
  confirming.value = true
  await nextTick()
  if (messageField.value) messageField.value.focus()
  else confirmButton.value?.focus()
}
async function cancelConfirm() {
  confirming.value = false
  await nextTick()
  mergeButton.value?.focus()
}
async function confirmMerge() {
  if (!confirming.value || props.busy || !canConfirm.value) return
  confirming.value = false
  const text = message.value.trim()
  emit(
    'merge',
    method.value,
    props.messageEditable && hasMessage.value ? text || undefined : undefined,
  )
  await nextTick()
  statusTitle.value?.focus()
}
// Holding Enter on Merge would otherwise repeat onto the Confirm button that takes focus.
function onEnter(e: KeyboardEvent) {
  if (e.repeat && !(e.target instanceof HTMLTextAreaElement)) e.preventDefault()
}
const canConfirm = computed(() => open.value && !draft.value && !blocked.value && props.canMerge)
const identity = computed(() =>
  [props.pull.number, props.pull.head, props.pull.base, props.pull.commits].join('\0'),
)
// The step shows a decision about one state of the pull request; any change to it voids that.
async function closeStep() {
  if (!confirming.value) return
  const had = !!confirmForm.value?.contains(document.activeElement)
  confirming.value = false
  if (!had) return
  await nextTick()
  const target =
    mergeButton.value && !mergeButton.value.disabled ? mergeButton.value : statusTitle.value
  target?.focus()
}
watch([identity, canConfirm], closeStep, { flush: 'pre' })
// A tip that becomes known is not a change; one that moves is.
watch(
  () => props.pull.head_commit,
  (now, before) => before !== undefined && now !== before && closeStep(),
  { flush: 'pre' },
)
watch(
  () => props.mergeMessage,
  (text) => {
    if (confirming.value && !edited.value) message.value = text ?? ''
  },
)
// aria-disabled, not disabled, so the button keeps focus while the app's request runs.
function onBranch() {
  if (props.branchBusy) return
  if (props.branchDeleted) emit('restoreBranch')
  else emit('deleteBranch')
}
const conflictHelp = computed(() => conflictCommands(props.pull))
const conflicts = computed(() => props.pull.conflicts ?? [])
const unknownMode = computed(() => conflicts.value.some(hasUnknownMode))
const current = computed(() => MERGE_METHODS.find((m) => m.id === method.value)!)
const menu = computed(() =>
  MERGE_METHODS.map((m) => ({ id: m.id, label: m.label, checked: m.id === method.value })),
)
const ICON = {
  success: 'check-circle',
  attention: 'lock',
  danger: 'alert',
  neutral: 'info',
  merged: 'merge',
}
const approvals = computed(
  () => props.pull.approvals ?? (props.pull.reviews && approvalCounts(props.pull.reviews)),
)
const threads = computed(() => props.pull.threads)
</script>

<template>
  <section :class="styles.box" :data-tone="status.tone" aria-label="Merge">
    <div :class="styles.head">
      <span :class="styles.icon" aria-hidden="true"><PynIcon :name="ICON[status.tone]" /></span>
      <div :class="styles.status">
        <h2 ref="statusTitle" :class="styles.title" tabindex="-1" data-status>
          {{ status.title }}
        </h2>
        <p :class="styles.text">{{ status.text }}</p>
      </div>
      <div v-if="open && draft && canReady" :class="styles.actions">
        <button
          type="button"
          :class="styles.ready"
          :disabled="busy"
          data-ready
          @click="emit('ready')"
        >
          Ready for review
        </button>
      </div>
      <div v-else-if="merged && canDeleteBranch" :class="styles.actions">
        <button
          type="button"
          :class="branchDeleted ? styles.ready : styles.danger"
          :aria-disabled="branchBusy || undefined"
          :aria-label="`${branchDeleted ? 'Restore' : 'Delete'} branch ${pull.head}`"
          :data-delete-branch="branchDeleted ? undefined : ''"
          :data-restore-branch="branchDeleted ? '' : undefined"
          @click="onBranch"
        >
          {{ branchDeleted ? 'Restore branch' : 'Delete branch' }}
        </button>
      </div>
      <div v-else-if="open && !draft && canMerge" :class="styles.actions">
        <span :class="styles.split">
          <button
            ref="mergeButton"
            type="button"
            :class="styles.merge"
            :disabled="blocked || busy"
            :title="current.hint"
            data-merge
            :aria-expanded="confirming"
            @click="toggleConfirm"
          >
            {{ busy ? 'Merging…' : current.label }}
          </button>
          <PynMenu
            :class="styles.methods"
            label="Merge method"
            :items="menu"
            align="end"
            fixed
            :disabled="blocked || busy"
            @select="method = $event as PullMergeMethod"
          >
            <PynIcon name="chevron" />
          </PynMenu>
        </span>
      </div>
    </div>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <p v-if="branchError" :class="styles.error" role="alert">{{ branchError }}</p>
    <p v-if="merged" :class="styles.deleted" role="status" data-branch-deleted>
      {{ branchDeleted ? `The branch ${pull.head} was deleted.` : '' }}
    </p>
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Escape cancels from any field of the step -->
    <form
      v-if="confirming"
      ref="confirmForm"
      :class="styles.confirm"
      aria-label="Confirm merge"
      data-confirm
      @submit.prevent.stop="confirmMerge"
      @keydown.esc.stop="cancelConfirm"
      @keydown.enter="onEnter"
    >
      <h3 :class="styles.heading">Confirm Merge</h3>
      <p :class="styles.text">
        {{ current.label }}: {{ pull.head }} into {{ pull.base }}. {{ current.hint }}.
      </p>
      <PynTextArea
        v-if="messageEditable && hasMessage"
        ref="messageField"
        v-model="message"
        label="Merge commit message"
        :rows="3"
        mono
        optional
        @update:model-value="edited = true"
      />
      <div v-else-if="mergeMessage && hasMessage" data-message>
        <h4 :class="styles.subheading">Merge Commit Message</h4>
        <p :class="styles.message">{{ mergeMessage }}</p>
      </div>
      <div :class="styles.confirmActions">
        <button
          ref="confirmButton"
          type="submit"
          :class="styles.merge"
          :disabled="busy"
          data-confirm-merge
        >
          Confirm merge
        </button>
        <button type="button" :class="styles.ready" data-cancel-merge @click="cancelConfirm">
          Cancel
        </button>
      </div>
    </form>
    <ul v-if="open && pull.conflicts?.length" :class="styles.list" aria-label="Conflicted paths">
      <li v-for="c in pull.conflicts" :key="c.path" :class="styles.row" data-conflict>
        <PynIcon name="alert" :class="styles.mark" />
        <span :class="styles.path">{{ c.path }}</span>
        <PynModeChip v-if="c.mode" :mode="c.mode" />
        <span :class="styles.kind">{{ c.kind.replace('_', ' ') }}</span>
        <p v-if="isBinarySharedConflict(c)" :class="styles.binary" data-binary-note>
          <PynIcon name="lock" :class="styles.mark" />
          <span>
            This file can't be merged. Mark it exclusive in <code>.pyn/pyn.toml</code> so the next
            person has to take the lock first.
            <a v-if="policyHref" :href="policyHref">Open the policy</a>
          </span>
        </p>
      </li>
    </ul>
    <details v-if="open && pull.conflicts?.length" :class="styles.help" data-conflict-help>
      <summary :class="styles.helpSummary">
        <span>Resolve on the command line</span>
        <PynIcon name="chevron" :class="styles.chevron" />
      </summary>
      <ol :class="styles.steps">
        <li>
          <p :class="styles.text">Fetch, and switch to {{ pull.head }}.</p>
          <PynCommandBlock :lines="conflictHelp.switch" label="switch commands" />
        </li>
        <li>
          <p :class="styles.text">
            Merge {{ pull.base }} into {{ pull.head }}. The merge stops on the conflicts.
          </p>
          <PynCommandBlock :lines="conflictHelp.merge" label="merge commands" />
        </li>
        <li>
          <p :class="styles.text" data-resolve-step>
            Resolve each conflicted file: edit it and remove the conflict markers, or keep one side
            of it with <code>pyn checkout --ours -- &lt;path&gt;</code> or
            <code>pyn checkout --theirs -- &lt;path&gt;</code>. A staged file counts as resolved, so
            stage each one only once it is.
          </p>
          <PynCommandBlock :lines="conflictHelp.stage" label="stage commands" />
        </li>
        <li>
          <p :class="styles.text" data-conclude-step>
            Take the lock of each exclusive file, conclude the merge and publish it.
            <code>pyn commit</code> refuses while a conflicted file is not staged.
            <template v-if="unknownMode">
              A file in an exclusive path needs <code>pyn lock &lt;path&gt;</code> before the
              commit.
            </template>
          </p>
          <PynCommandBlock :lines="conflictHelp.conclude" label="conclude commands" />
        </li>
      </ol>
    </details>
    <section v-if="open && others.length" :class="styles.locks" data-locks aria-label="Locks">
      <div :class="styles.locksHead">
        <h3 :class="styles.heading">Locked by Others</h3>
        <button
          v-if="canForceUnlock && others.length > 1 && !forcingAll"
          type="button"
          :class="styles.danger"
          :disabled="unlockBusy"
          data-force-all
          @click="startForceAll"
        >
          Force unlock all
        </button>
      </div>
      <PynReasonForm
        v-if="canForceUnlock && forcingAll"
        :class="styles.reason"
        :label="`Reason for unlocking all ${others.length} paths`"
        confirm-label="Force unlock all"
        :busy="unlockBusy"
        @confirm="confirmForceAll"
        @cancel="forcingAll = false"
      />
      <p v-if="unlockError" :class="styles.unlockError" role="alert">{{ unlockError }}</p>
      <ul :class="styles.list">
        <li v-for="l in others" :key="l.path" :class="styles.row" data-lock>
          <PynIcon name="file" :class="styles.mark" />
          <span :class="styles.path">{{ l.path }}</span>
          <span v-if="l.agent && l.owner === me" :class="styles.agentLock" data-agent-lock
            >Your agent {{ l.agent }}</span
          >
          <PynLockBadge v-else :lock="l" :me="me" :now="now" />
          <button
            v-if="canForceUnlock && forcing !== l.path"
            type="button"
            :class="styles.danger"
            :disabled="unlockBusy"
            :aria-label="`Force unlock ${l.path}`"
            data-force
            @click="startForce(l.path)"
          >
            Force unlock
          </button>
          <PynReasonForm
            v-else-if="canForceUnlock"
            :class="styles.reason"
            :label="`Reason for unlocking ${l.path}`"
            :busy="unlockBusy"
            @confirm="confirmForce(l.path, $event)"
            @cancel="forcing = ''"
          />
        </li>
      </ul>
    </section>
    <div v-if="open" :class="styles.segments">
      <div :class="styles.segment" data-segment="checks">
        <h3 :class="styles.heading">Checks</h3>
        <p :class="styles.note">Not supported yet</p>
      </div>
      <div :class="styles.segment" data-segment="comments">
        <h3 :class="styles.heading">
          Comments<span v-if="threads" :class="styles.note">
            {{ threads.resolved }} / {{ threads.total }} resolved</span
          ><span v-else-if="pull.comments" :class="styles.note" data-comment-count>
            {{ pull.comments }} {{ pull.comments === 1 ? 'comment' : 'comments' }}</span
          >
        </h3>
        <span v-if="threads?.total" :class="styles.bar" data-bar
          ><span :style="{ width: `${segmentFill(threads?.resolved ?? 0, threads?.total ?? 0)}%` }"
        /></span>
        <p v-if="!threads" :class="styles.note">
          {{ pull.comments ? 'Unresolved threads are not supported yet' : 'Not supported yet' }}
        </p>
      </div>
      <div :class="styles.segment" data-segment="approvals">
        <h3 :class="styles.heading">
          Approvals<span v-if="approvals" :class="styles.note" data-approvals>
            {{ approvalsText(approvals) }}</span
          >
        </h3>
        <span v-if="approvals?.required" :class="styles.bar" data-bar
          ><span
            :style="{
              width: `${segmentFill(approvals?.approved ?? 0, approvals?.required ?? 0)}%`,
            }"
        /></span>
        <p v-if="!approvals" :class="styles.note">Not supported yet</p>
      </div>
    </div>
  </section>
</template>
