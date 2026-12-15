<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import I18nT from './PynI18nT.vue'
import PynCommandBlock from './PynCommandBlock.vue'
import PynIcon from './PynIcon.vue'
import PynLockBadge from './PynLockBadge.vue'
import PynMenu from './PynMenu.vue'
import PynModeChip from './PynModeChip.vue'
import PynReasonForm from './PynReasonForm.vue'
import PynTextArea from './PynTextArea.vue'
import styles from '../styles/PynMergeBox.module.scss'
import {
  conflictCommands,
  hasUnknownMode,
  isBinarySharedConflict,
  isDraft,
  mergeBlockers,
  mergeMethods,
  mergeStatus,
  pullLocksByOthers,
  segmentFill,
} from '../state/pull-request.state'
import { useT } from '../state/i18n.state'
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

const { t } = useT()
const CODE = {
  policy: '.pyn/pyn.toml',
  ours: 'pyn checkout --ours -- <path>',
  theirs: 'pyn checkout --theirs -- <path>',
  commit: 'pyn commit',
  lock: 'pyn lock <path>',
}
const status = computed(() => mergeStatus(props.pull, props.me, t))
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
const methods = computed(() => mergeMethods(t))
const current = computed(() => methods.value.find((m) => m.id === method.value)!)
const menu = computed(() =>
  methods.value.map((m) => ({ id: m.id, label: m.label, checked: m.id === method.value })),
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
  <section :class="styles.box" :data-tone="status.tone" :aria-label="t('mergeBox.label')">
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
          {{ t('mergeBox.ready') }}
        </button>
      </div>
      <div v-else-if="merged && canDeleteBranch" :class="styles.actions">
        <button
          type="button"
          :class="branchDeleted ? styles.ready : styles.danger"
          :aria-disabled="branchBusy || undefined"
          :aria-label="
            branchDeleted
              ? t('mergeBox.restoreLabel', { branch: pull.head })
              : t('mergeBox.deleteLabel', { branch: pull.head })
          "
          :data-delete-branch="branchDeleted ? undefined : ''"
          :data-restore-branch="branchDeleted ? '' : undefined"
          @click="onBranch"
        >
          {{ branchDeleted ? t('mergeBox.restore') : t('mergeBox.delete') }}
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
            {{ busy ? t('mergeBox.merging') : current.label }}
          </button>
          <PynMenu
            :class="styles.methods"
            :label="t('mergeBox.method')"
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
      {{ branchDeleted ? t('mergeBox.deleted', { branch: pull.head }) : '' }}
    </p>
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Escape cancels from any field of the step -->
    <form
      v-if="confirming"
      ref="confirmForm"
      :class="styles.confirm"
      :aria-label="t('mergeBox.confirm.label')"
      data-confirm
      @submit.prevent.stop="confirmMerge"
      @keydown.esc.stop="cancelConfirm"
      @keydown.enter="onEnter"
    >
      <h3 :class="styles.heading">{{ t('mergeBox.confirm.title') }}</h3>
      <p :class="styles.text">
        {{
          t('mergeBox.confirm.text', {
            method: current.label,
            head: pull.head,
            base: pull.base,
            hint: current.hint,
          })
        }}
      </p>
      <PynTextArea
        v-if="messageEditable && hasMessage"
        ref="messageField"
        v-model="message"
        :label="t('mergeBox.confirm.message')"
        :rows="3"
        mono
        optional
        @update:model-value="edited = true"
      />
      <div v-else-if="mergeMessage && hasMessage" data-message>
        <h4 :class="styles.subheading">{{ t('mergeBox.confirm.messageTitle') }}</h4>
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
          {{ t('mergeBox.confirm.merge') }}
        </button>
        <button type="button" :class="styles.ready" data-cancel-merge @click="cancelConfirm">
          {{ t('mergeBox.confirm.cancel') }}
        </button>
      </div>
    </form>
    <ul
      v-if="open && pull.conflicts?.length"
      :class="styles.list"
      :aria-label="t('mergeBox.conflicts.label')"
    >
      <li v-for="c in pull.conflicts" :key="c.path" :class="styles.row" data-conflict>
        <PynIcon name="alert" :class="styles.mark" />
        <span :class="styles.path">{{ c.path }}</span>
        <PynModeChip v-if="c.mode" :mode="c.mode" />
        <span :class="styles.kind">{{ c.kind.replace('_', ' ') }}</span>
        <p v-if="isBinarySharedConflict(c)" :class="styles.binary" data-binary-note>
          <PynIcon name="lock" :class="styles.mark" />
          <span>
            <I18nT keypath="mergeBox.conflicts.binary">
              <template #file
                ><code>{{ CODE.policy }}</code></template
              >
            </I18nT>
            <a v-if="policyHref" :href="policyHref">{{ t('mergeBox.conflicts.policy') }}</a>
          </span>
        </p>
      </li>
    </ul>
    <details v-if="open && pull.conflicts?.length" :class="styles.help" data-conflict-help>
      <summary :class="styles.helpSummary">
        <span>{{ t('mergeBox.help.title') }}</span>
        <PynIcon name="chevron" :class="styles.chevron" />
      </summary>
      <ol :class="styles.steps">
        <li>
          <p :class="styles.text">{{ t('mergeBox.help.switch', { head: pull.head }) }}</p>
          <PynCommandBlock
            :lines="conflictHelp.switch"
            :label="t('mergeBox.help.switchCommands')"
          />
        </li>
        <li>
          <p :class="styles.text">
            {{ t('mergeBox.help.merge', { base: pull.base, head: pull.head }) }}
          </p>
          <PynCommandBlock :lines="conflictHelp.merge" :label="t('mergeBox.help.mergeCommands')" />
        </li>
        <li>
          <p :class="styles.text" data-resolve-step>
            <I18nT keypath="mergeBox.help.resolve">
              <template #ours
                ><code>{{ CODE.ours }}</code></template
              >
              <template #theirs
                ><code>{{ CODE.theirs }}</code></template
              >
            </I18nT>
          </p>
          <PynCommandBlock :lines="conflictHelp.stage" :label="t('mergeBox.help.stageCommands')" />
        </li>
        <li>
          <p :class="styles.text" data-conclude-step>
            <I18nT keypath="mergeBox.help.conclude">
              <template #commit
                ><code>{{ CODE.commit }}</code></template
              >
            </I18nT>
            <I18nT v-if="unknownMode" keypath="mergeBox.help.unknownMode">
              <template #lock
                ><code>{{ CODE.lock }}</code></template
              >
            </I18nT>
          </p>
          <PynCommandBlock
            :lines="conflictHelp.conclude"
            :label="t('mergeBox.help.concludeCommands')"
          />
        </li>
      </ol>
    </details>
    <section
      v-if="open && others.length"
      :class="styles.locks"
      data-locks
      :aria-label="t('mergeBox.locks.label')"
    >
      <div :class="styles.locksHead">
        <h3 :class="styles.heading">{{ t('mergeBox.locks.title') }}</h3>
        <button
          v-if="canForceUnlock && others.length > 1 && !forcingAll"
          type="button"
          :class="styles.danger"
          :disabled="unlockBusy"
          data-force-all
          @click="startForceAll"
        >
          {{ t('mergeBox.locks.forceAll') }}
        </button>
      </div>
      <PynReasonForm
        v-if="canForceUnlock && forcingAll"
        :class="styles.reason"
        :label="t('mergeBox.locks.reasonAll', others.length)"
        :confirm-label="t('mergeBox.locks.forceAll')"
        :busy="unlockBusy"
        @confirm="confirmForceAll"
        @cancel="forcingAll = false"
      />
      <p v-if="unlockError" :class="styles.unlockError" role="alert">{{ unlockError }}</p>
      <ul :class="styles.list">
        <li v-for="l in others" :key="l.path" :class="styles.row" data-lock>
          <PynIcon name="file" :class="styles.mark" />
          <span :class="styles.path">{{ l.path }}</span>
          <span v-if="l.agent && l.owner === me" :class="styles.agentLock" data-agent-lock>{{
            t('mergeBox.locks.yourAgent', { agent: l.agent })
          }}</span>
          <PynLockBadge v-else :lock="l" :me="me" :now="now" />
          <button
            v-if="canForceUnlock && forcing !== l.path"
            type="button"
            :class="styles.danger"
            :disabled="unlockBusy"
            :aria-label="t('mergeBox.locks.forceLabel', { path: l.path })"
            data-force
            @click="startForce(l.path)"
          >
            {{ t('mergeBox.locks.force') }}
          </button>
          <PynReasonForm
            v-else-if="canForceUnlock"
            :class="styles.reason"
            :label="t('mergeBox.locks.reason', { path: l.path })"
            :busy="unlockBusy"
            @confirm="confirmForce(l.path, $event)"
            @cancel="forcing = ''"
          />
        </li>
      </ul>
    </section>
    <div v-if="open" :class="styles.segments">
      <div :class="styles.segment" data-segment="checks">
        <h3 :class="styles.heading">{{ t('mergeBox.checks') }}</h3>
        <p :class="styles.note">{{ t('mergeBox.unsupported') }}</p>
      </div>
      <div :class="styles.segment" data-segment="comments">
        <h3 :class="styles.heading">
          {{ t('mergeBox.comments.title')
          }}<span v-if="threads" :class="styles.note">
            {{
              t('mergeBox.comments.resolved', { resolved: threads.resolved, total: threads.total })
            }}</span
          ><span v-else-if="pull.comments" :class="styles.note" data-comment-count>
            {{ t('mergeBox.comments.count', pull.comments) }}</span
          >
        </h3>
        <span v-if="threads?.total" :class="styles.bar" data-bar
          ><span :style="{ width: `${segmentFill(threads?.resolved ?? 0, threads?.total ?? 0)}%` }"
        /></span>
        <p v-if="!threads" :class="styles.note">
          {{ pull.comments ? t('mergeBox.comments.unsupported') : t('mergeBox.unsupported') }}
        </p>
      </div>
      <div :class="styles.segment" data-segment="approvals">
        <h3 :class="styles.heading">
          {{ t('mergeBox.approvals')
          }}<span v-if="approvals" :class="styles.note" data-approvals>
            {{ approvalsText(approvals, t) }}</span
          >
        </h3>
        <span v-if="approvals?.required" :class="styles.bar" data-bar
          ><span
            :style="{
              width: `${segmentFill(approvals?.approved ?? 0, approvals?.required ?? 0)}%`,
            }"
        /></span>
        <p v-if="!approvals" :class="styles.note">{{ t('mergeBox.unsupported') }}</p>
      </div>
    </div>
  </section>
</template>
