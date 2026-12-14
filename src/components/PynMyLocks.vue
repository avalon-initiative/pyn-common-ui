<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref } from 'vue'
import PynLockIcon from './PynLockIcon.vue'
import PynTakeOverAction from './PynTakeOverAction.vue'
import styles from '../styles/PynMyLocks.module.scss'
import { formatDateTime } from '../utils/datetime'
import { formatLease } from '../utils/lease'
import { myLockKey } from '../state/my-locks.state'
import { lockUsageText } from '../state/lock-limit.state'
import { repoPath, repoSlug } from '../state/repo.state'
import type { MyLock, ReleaseFailure } from '../types/lock.types'

const props = defineProps<{
  locks: MyLock[]
  failures?: ReleaseFailure[]
  now?: Date
  busy?: boolean
  error?: string
  /** Shows Renew on each lock. */
  renewable?: boolean
  /** Shows Take over on each lock an agent holds. */
  takeable?: boolean
  /** The agent every lock here belongs to, when the locks carry no `agent` of their own. */
  agent?: string
  /** Lock limit of each repository by `owner/name`; adds a usage line for each listed repository that has locks here. */
  limits?: Record<string, number>
  /** Replaces the empty message; an empty string or the `empty` slot replaces it entirely. */
  empty?: string
}>()
const emit = defineEmits<{
  release: [MyLock]
  renew: [MyLock]
  takeOver: [MyLock]
  releaseAll: []
}>()

const confirming = ref(false)

const failureFor = (lock: MyLock) =>
  props.failures?.find((f) => myLockKey(f.lock) === myLockKey(lock))?.message

const usage = computed(() =>
  Object.entries(props.limits ?? {})
    .map(([repo, limit]) => ({
      repo,
      limit,
      held: props.locks.filter((l) => repoSlug(l) === repo).length,
      agents: props.locks.some((l) => repoSlug(l) === repo && (l.agent || props.agent)),
    }))
    .filter((u) => u.held > 0),
)

function releaseAll() {
  confirming.value = false
  emit('releaseAll')
}
</script>

<template>
  <section :class="styles.page">
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div v-if="locks.length" :class="styles.box">
      <div :class="styles.bar">
        <p :class="styles.count">
          {{ locks.length }} active {{ locks.length === 1 ? 'lock' : 'locks' }}
        </p>
        <form v-if="confirming" :class="styles.confirm" @submit.prevent="releaseAll">
          <span>Release all {{ locks.length }}?</span>
          <button type="submit" :class="styles.danger" :disabled="busy">Release all</button>
          <button type="button" :class="styles.quiet" @click="confirming = false">Cancel</button>
        </form>
        <button
          v-else
          type="button"
          :class="styles.danger"
          :disabled="busy"
          @click="confirming = true"
        >
          Release all
        </button>
      </div>
      <ul v-if="usage.length" :class="styles.usage" aria-label="Lock limits">
        <li v-for="u in usage" :key="u.repo">
          {{ lockUsageText(u.held, u.limit, `in ${u.repo}`, u.agents) }}
        </li>
      </ul>
      <ul :class="styles.list">
        <li v-for="lock in locks" :key="myLockKey(lock)" :class="styles.item">
          <span :class="styles.what">
            <a :href="repoPath(lock)" :class="styles.repo">{{ repoSlug(lock) }}</a>
            <span :class="styles.path"
              ><PynLockIcon :class="styles.lockIcon" />{{ lock.path }}</span
            >
            <span v-if="lock.agent" :class="styles.meta">Agent {{ lock.agent }}</span>
            <span v-if="failureFor(lock)" :class="styles.failure" role="alert">{{
              failureFor(lock)
            }}</span>
          </span>
          <span :class="styles.meta" :title="`Expires ${formatDateTime(lock.expires_at)}`">{{
            formatLease(lock.expires_at, now ?? new Date())
          }}</span>
          <span :class="styles.actions">
            <button
              v-if="renewable"
              type="button"
              :class="styles.quiet"
              :disabled="busy"
              :aria-label="`Renew ${lock.path}`"
              @click="emit('renew', lock)"
            >
              Renew
            </button>
            <PynTakeOverAction
              v-if="takeable && (lock.agent || agent)"
              :class="styles.quiet"
              :path="lock.path"
              :agent="(lock.agent || agent)!"
              :disabled="busy"
              @take-over="emit('takeOver', lock)"
            />
            <button
              type="button"
              :class="styles.quiet"
              :disabled="busy"
              @click="emit('release', lock)"
            >
              Release
            </button>
          </span>
        </li>
      </ul>
    </div>
    <slot v-else name="empty">
      <p v-if="empty !== ''" :class="styles.empty">{{ empty ?? 'You hold no locks.' }}</p>
    </slot>
  </section>
</template>
