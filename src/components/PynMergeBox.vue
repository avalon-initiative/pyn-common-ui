<script setup lang="ts">
import { computed, ref } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLockBadge from './PynLockBadge.vue'
import PynMenu from './PynMenu.vue'
import PynReasonForm from './PynReasonForm.vue'
import styles from '../styles/PynMergeBox.module.scss'
import {
  MERGE_METHODS,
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
  }>(),
  { canMerge: true, canMarkReady: undefined },
)
const method = defineModel<PullMergeMethod>('method', { default: 'allow' })
const emit = defineEmits<{
  merge: [method: PullMergeMethod]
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
        <h2 :class="styles.title" data-status>{{ status.title }}</h2>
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
      <div v-else-if="open && !draft && canMerge" :class="styles.actions">
        <span :class="styles.split">
          <button
            type="button"
            :class="styles.merge"
            :disabled="blocked || busy"
            :title="current.hint"
            data-merge
            @click="emit('merge', method)"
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
    <ul v-if="open && pull.conflicts?.length" :class="styles.list" aria-label="Conflicted paths">
      <li v-for="c in pull.conflicts" :key="c.path" :class="styles.row" data-conflict>
        <PynIcon name="alert" :class="styles.mark" />
        <span :class="styles.path">{{ c.path }}</span>
        <span :class="styles.kind">{{ c.kind.replace('_', ' ') }}</span>
      </li>
    </ul>
    <section v-if="open && others.length" :class="styles.locks" data-locks aria-label="Locks">
      <div :class="styles.locksHead">
        <h3 :class="styles.heading">Locked by others</h3>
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
          <PynLockBadge :lock="l" :me="me" :now="now" />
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
