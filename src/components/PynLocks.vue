<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { ref } from 'vue'
import PynLockIcon from './PynLockIcon.vue'
import PynPerson from './PynPerson.vue'
import PynModeChip from './PynModeChip.vue'
import PynReasonForm from './PynReasonForm.vue'
import styles from '../styles/PynLocks.module.scss'
import { formatDateTime } from '../utils/datetime'
import { formatLease } from '../utils/lease'
import type { LockInfo } from '../types/lock.types'

defineProps<{
  locks: LockInfo[]
  canForce?: boolean
  now?: Date
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ forceUnlock: [{ path: string; reason: string }] }>()

const forcing = ref('')

function confirm(reason: string) {
  emit('forceUnlock', { path: forcing.value, reason })
  forcing.value = ''
}
</script>

<template>
  <section :class="styles.page">
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div v-if="locks.length" :class="styles.box">
      <div :class="styles.head">
        {{ locks.length }} {{ locks.length === 1 ? 'lock' : 'locks' }} held
      </div>
      <ul :class="styles.list">
        <li v-for="lock in locks" :key="lock.path" :class="styles.item">
          <span :class="styles.path"
            ><PynLockIcon :class="styles.lockIcon" /><template
              v-for="(part, i) in lock.path.split(/(?<=\/)/)"
              :key="i"
              >{{ part }}<wbr /></template
          ></span>
          <span :class="styles.info">
            <PynModeChip mode="exclusive" />
            <span
              v-if="lock.owner || lock.expires_at"
              :class="styles.meta"
              :title="lock.expires_at ? `Expires ${formatDateTime(lock.expires_at)}` : undefined"
            >
              <PynPerson
                v-if="lock.owner"
                :name="lock.owner"
                :identity="lock.identity"
                account
              /><template v-if="lock.agent"> ({{ lock.agent }})</template
              ><template v-if="lock.owner && lock.expires_at"> · </template
              >{{ formatLease(lock.expires_at, now ?? new Date()) }}</span
            >
          </span>
          <button
            v-if="canForce && forcing !== lock.path"
            type="button"
            :class="[styles.danger, styles.action]"
            @click="forcing = lock.path"
          >
            Force unlock
          </button>
          <PynReasonForm
            v-else-if="forcing === lock.path"
            :class="styles.reason"
            :label="`Reason for unlocking ${lock.path}`"
            confirm-label="Unlock"
            :busy="busy"
            @confirm="confirm"
            @cancel="forcing = ''"
          />
        </li>
      </ul>
    </div>
    <p v-else :class="styles.empty">No locks are held.</p>
  </section>
</template>
