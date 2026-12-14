<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynDialog from './PynDialog.vue'
import PynLockBadge from './PynLockBadge.vue'
import PynMarkdown from './PynMarkdown.vue'
import PynModeChip from './PynModeChip.vue'
import PynPolicyPreview from './PynPolicyPreview.vue'
import PynSegmentedControl from './PynSegmentedControl.vue'
import PynTextArea from './PynTextArea.vue'
import PynTextEditor from './PynTextEditor.vue'
import PynTextField from './PynTextField.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynFileEditor.module.scss'
import { fileKind, parentOf } from '../state/blob.state'
import { defaultCommitMessage, POLICY_FILE, suggestedBranch } from '../state/file-editor.state'
import { formatLease, lockState } from '../utils/lease'
import { refNameProblem } from '../utils/refname'
import type { FileCommit, FileCommitTarget, FileEditProblem } from '../types/file-editor.types'
import type { LockInfo, Mode } from '../types/lock.types'
import type { PolicyPreview, PolicyProblem } from '../types/policy.types'

const props = withDefaults(
  defineProps<{
    owner: string
    name: string
    path: string
    /** The branch the file was opened on. */
    branch: string
    /** The text differs from the file as opened; Commit stays disabled otherwise. */
    dirty?: boolean
    loading?: boolean
    loadError?: string
    /** A commit is in progress. */
    busy?: boolean
    /** Why nothing can be committed at all; the file opens read-only. */
    readonlyReason?: string
    mode?: Mode
    lock?: LockInfo | null
    /** The app is taking the lock. */
    locking?: boolean
    me?: string
    now?: Date
    /** Why this branch takes no direct commit; only the new branch choice is left. */
    directBlocked?: string
    /** Offers committing to a new branch and opening a pull request. */
    canBranch?: boolean
    /** Existing branch names, to check and suggest the new one. */
    branches?: string[]
    /** The server's refusal of the new branch name. */
    branchError?: string
    problem?: FileEditProblem | null
    /** Problems marked by line in the text. */
    problems?: PolicyProblem[]
    /** `.pyn/pyn.toml` only: what the edited policy would change, loaded on `preview`. */
    policyPreview?: PolicyPreview | null
    previewLoading?: boolean
    previewError?: string
  }>(),
  { canBranch: true },
)

const text = defineModel<string>('text', { required: true })
const message = defineModel<string>('message', { default: '' })
const description = defineModel<string>('description', { default: '' })
const target = defineModel<FileCommitTarget>('target', { default: 'direct' })
const branchName = defineModel<string>('branchName', { default: '' })

const emit = defineEmits<{
  commit: [commit: FileCommit]
  cancel: []
  /** The Preview tab of the policy opened, or its retry; clear the old preview and load one. */
  preview: [text: string]
  takeLock: []
  /** Replace the text with the file as it is now. */
  reload: []
  /** Close the `problem` notice. */
  dismiss: []
  selectPath: [path: string]
}>()

const id = useId()
const formId = `${id}-commit`
const isPolicy = computed(() => props.path === POLICY_FILE)
const isMarkdown = computed(() => fileKind(props.path) === 'markdown')

const exclusive = computed(() => props.mode === 'exclusive')
const lockIs = computed(() => lockState(props.lock, props.me, props.now ?? new Date()))
const mine = computed(() => exclusive.value && lockIs.value === 'mine')
const taken = computed(
  () => exclusive.value && lockIs.value !== 'mine' && lockIs.value !== 'available',
)
const unlocked = computed(() => exclusive.value && !props.locking && lockIs.value === 'available')
const lease = computed(() => formatLease(props.lock?.expires_at, props.now ?? new Date()))

const frozen = computed(() => !!props.readonlyReason || (!!props.directBlocked && !props.canBranch))
const readonly = computed(
  () => frozen.value || taken.value || !!props.locking || !!props.busy || !!props.loading,
)
const committable = computed(
  () => !!props.dirty && !readonly.value && !props.loadError && (!exclusive.value || mine.value),
)

const view = ref<'edit' | 'preview'>('edit')
const views = [
  { value: 'edit', label: 'Edit' },
  { value: 'preview', label: 'Preview' },
]
const hasPreview = computed(() => isPolicy.value || isMarkdown.value)
// The text the policy preview was last asked for.
const asked = ref<string | null>(null)
const reviewed = computed(
  () =>
    asked.value === text.value &&
    !!props.policyPreview &&
    !props.previewLoading &&
    !props.previewError,
)
function askPreview() {
  asked.value = text.value
  emit('preview', text.value)
}
watch(view, (v) => {
  if (v === 'preview' && isPolicy.value) askPreview()
})
const names = computed(() => props.branches ?? [])
const effective = computed<FileCommitTarget>(() => {
  if (!props.canBranch) return 'direct'
  return props.directBlocked ? 'branch' : target.value
})
const nameProblem = computed(() =>
  branchName.value
    ? refNameProblem('branch', branchName.value, names.value)
    : 'Name the new branch.',
)

const open = ref(false)
// These are fixed in the editor, not in the dialog; rejected rules are marked in the text.
watch(
  () => props.problem,
  (problem) => {
    if (problem?.kind !== 'invalid_rules' && problem?.kind !== 'stale_base') return
    open.value = false
    if (problem.kind === 'invalid_rules') view.value = 'edit'
  },
)
function startCommit() {
  if (!committable.value) return
  // A policy change is committed only after its effect was shown.
  if (isPolicy.value && !reviewed.value) {
    if (view.value === 'preview') askPreview()
    else view.value = 'preview'
    return
  }
  if (!branchName.value) branchName.value = suggestedBranch(props.me, names.value)
  open.value = true
}

function submit() {
  if (!committable.value) return
  const branching = effective.value === 'branch'
  if (branching && nameProblem.value) return
  const subject = message.value.trim() || defaultCommitMessage(props.path)
  const body = description.value.trim()
  emit('commit', {
    text: text.value,
    message: subject,
    description: body,
    fullMessage: body ? `${subject}\n\n${body}` : subject,
    target: effective.value,
    ...(branching ? { branch: branchName.value } : {}),
  })
}

const confirming = ref<'cancel' | 'reload' | null>(null)
function leave(action: 'cancel' | 'reload') {
  if (props.dirty) confirming.value = action
  else if (action === 'cancel') emit('cancel')
  else emit('reload')
}
function confirmLeave() {
  const action = confirming.value
  confirming.value = null
  if (action === 'cancel') emit('cancel')
  else if (action === 'reload') emit('reload')
}

function onUnload(e: BeforeUnloadEvent) {
  if (props.dirty) e.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', onUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', onUnload))

const PROBLEM_TITLES: Record<FileEditProblem['kind'], string> = {
  stale_base: 'This file changed while you were editing it',
  review_required: 'This branch takes changes through a pull request',
  invalid_rules: 'Invalid rules',
  error: 'Could not commit',
}
const PROBLEM_TEXT: Record<FileEditProblem['kind'], string> = {
  stale_base:
    'Someone committed a newer version, so yours was not saved. Reloading replaces your edits: copy anything you want to keep first.',
  review_required: 'Commit to a new branch and open a pull request instead.',
  invalid_rules: 'The policy was not saved because of the problem below.',
  error: 'Something went wrong. Try again.',
}
const problemText = computed(() => {
  const p = props.problem
  if (!p) return ''
  if (p.kind === 'error') return p.message || PROBLEM_TEXT.error
  return p.message ? `${PROBLEM_TEXT[p.kind]} ${p.message}` : PROBLEM_TEXT[p.kind]
})
</script>

<template>
  <section :class="styles.editor" :aria-labelledby="`${id}-title`">
    <header :class="styles.header">
      <div :class="styles.heading">
        <h2 :id="`${id}-title`" :class="styles.title">
          Editing <code :class="styles.path">{{ path }}</code>
        </h2>
        <p :class="styles.meta">
          <span
            >on <code>{{ branch }}</code></span
          >
          <PynModeChip v-if="mode" :mode="mode" />
          <PynLockBadge v-if="exclusive" :lock="lock" :me="me" :now="now" />
        </p>
      </div>
      <div :class="styles.actions">
        <button
          type="button"
          :class="styles.button"
          :disabled="busy"
          data-cancel
          @click="leave('cancel')"
        >
          Cancel changes
        </button>
        <button
          type="button"
          :class="styles.primary"
          :disabled="!committable"
          data-start-commit
          @click="startCommit"
        >
          Commit changes…
        </button>
      </div>
    </header>

    <p v-if="readonlyReason" :class="styles.notice" data-notice="readonly">{{ readonlyReason }}</p>
    <p v-else-if="directBlocked && !canBranch" :class="styles.notice" data-notice="readonly">
      {{ directBlocked }}
    </p>
    <p v-else-if="directBlocked" :class="styles.hint" data-notice="blocked">{{ directBlocked }}</p>

    <p v-if="locking" :class="styles.notice" role="status" data-notice="locking">
      Taking the lock…
    </p>
    <div v-else-if="taken" :class="[styles.notice, styles.warn]" role="alert" data-notice="held">
      <p :class="styles.text">
        <strong
          ><PynPerson
            v-if="lock?.owner"
            :name="lock.owner"
            :identity="lock.identity"
            account
          /><template v-else>Someone else</template></strong
        >
        holds the lock on this file{{ lease ? ` for another ${lease}` : '' }}, so it cannot be
        edited.
      </p>
    </div>
    <div
      v-else-if="unlocked && !frozen"
      :class="[styles.notice, styles.warn]"
      data-notice="unlocked"
    >
      <p :class="styles.text" role="status">
        This file is exclusive and you do not hold its lock. Take the lock to commit.
      </p>
      <button
        type="button"
        :class="styles.button"
        :disabled="busy"
        data-take-lock
        @click="emit('takeLock')"
      >
        Take lock
      </button>
    </div>
    <p v-else-if="mine" :class="styles.hint" data-notice="mine">
      You hold the lock{{ lease ? ` for another ${lease}` : '' }}. Committing releases it.
    </p>

    <div
      v-if="problem && !open"
      :class="[styles.notice, problem.kind === 'stale_base' ? styles.warn : styles.danger]"
      role="alert"
      data-problem
    >
      <h3 :class="styles.noticeTitle">{{ PROBLEM_TITLES[problem.kind] }}</h3>
      <p :class="styles.text">{{ problemText }}</p>
      <div :class="styles.actions">
        <button
          v-if="problem.kind === 'stale_base'"
          type="button"
          :class="styles.button"
          :disabled="busy"
          data-reload
          @click="leave('reload')"
        >
          Reload latest
        </button>
        <button type="button" :class="styles.button" data-dismiss @click="emit('dismiss')">
          Keep editing
        </button>
      </div>
    </div>

    <p v-if="loading" :class="styles.hint" role="status">Loading the file…</p>
    <p v-else-if="loadError" :class="styles.loadError" role="alert">{{ loadError }}</p>
    <template v-else>
      <PynSegmentedControl
        v-if="hasPreview"
        v-model="view"
        :class="styles.views"
        legend="Editor view"
        :options="views"
      />
      <!-- Kept while previewing, so the undo history survives. -->
      <div v-show="view === 'edit'" :class="styles.area">
        <PynTextEditor
          v-model:text="text"
          :label="`Contents of ${path}`"
          :highlight="isPolicy ? 'toml' : undefined"
          :problems="problems"
          :readonly="readonly"
          tab-indents
          @save="startCommit"
        />
      </div>
      <template v-if="view === 'preview'">
        <template v-if="isPolicy">
          <p v-if="dirty && !readonly" :class="styles.hint" role="status">
            {{
              reviewed
                ? 'Checked. Commit changes when ready.'
                : 'Check what this changes, then commit.'
            }}
          </p>
          <PynPolicyPreview
            :preview="policyPreview"
            :loading="previewLoading"
            :error="previewError"
            hide-actions
            @retry="askPreview"
            @select-path="emit('selectPath', $event)"
          />
        </template>
        <div v-else :class="styles.rendered">
          <PynMarkdown
            :source="text"
            :owner="owner"
            :name="name"
            :dir="parentOf(path)"
            :branch="branch"
          />
        </div>
      </template>
    </template>

    <PynDialog :open="open" title="Commit changes" size="lg" @close="open = false">
      <form :id="formId" :class="styles.form" novalidate @submit.prevent="submit">
        <p v-if="problem" :class="styles.formError" role="alert" data-form-problem>
          {{ PROBLEM_TITLES[problem.kind] }}. {{ problemText }}
        </p>
        <PynTextField
          v-model="message"
          label="Commit message"
          :placeholder="defaultCommitMessage(path)"
          :disabled="busy"
        />
        <PynTextArea
          v-model="description"
          label="Description"
          optional
          :rows="4"
          :disabled="busy"
          @submit="submit"
        />
        <fieldset :class="styles.targets" :disabled="busy">
          <legend :class="styles.legend">Where to commit</legend>
          <label :class="styles.choice">
            <input
              type="radio"
              :name="`${id}-target`"
              value="direct"
              :checked="effective === 'direct'"
              :disabled="!!directBlocked"
              :aria-describedby="directBlocked ? `${id}-blocked` : undefined"
              @change="target = 'direct'"
            />
            <span
              >Commit directly to <code>{{ branch }}</code></span
            >
          </label>
          <p v-if="directBlocked" :id="`${id}-blocked`" :class="styles.why">{{ directBlocked }}</p>
          <label v-if="canBranch" :class="styles.choice">
            <input
              type="radio"
              :name="`${id}-target`"
              value="branch"
              :checked="effective === 'branch'"
              @change="target = 'branch'"
            />
            <span>Commit to a new branch and open a pull request</span>
          </label>
        </fieldset>
        <template v-if="effective === 'branch'">
          <PynTextField
            v-model="branchName"
            label="New branch name"
            mono
            :error="nameProblem || branchError"
            :disabled="busy"
          />
          <p v-if="isPolicy" :class="styles.hint">
            The policy applies once this reaches the default branch.
          </p>
        </template>
        <p v-if="mine" :class="styles.hint">Committing releases your lock.</p>
        <p v-else-if="exclusive" :class="styles.formError" role="alert">
          You no longer hold the lock. Close this and take it again.
        </p>
      </form>
      <template #footer>
        <button type="button" :class="styles.button" :disabled="busy" @click="open = false">
          Keep editing
        </button>
        <button
          type="submit"
          :form="formId"
          :class="styles.primary"
          :disabled="!committable"
          data-submit
        >
          {{ busy ? 'Committing…' : effective === 'branch' ? 'Propose changes' : 'Commit changes' }}
        </button>
      </template>
    </PynDialog>

    <PynConfirmDialog
      :open="!!confirming"
      title="Discard your changes?"
      confirm-label="Discard changes"
      cancel-label="Keep editing"
      danger
      @confirm="confirmLeave"
      @close="confirming = null"
    >
      <p :class="styles.text">Your edits to {{ path }} have not been committed.</p>
    </PynConfirmDialog>
  </section>
</template>
