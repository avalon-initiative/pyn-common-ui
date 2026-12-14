<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId } from 'vue'
import PynMyLocks from './PynMyLocks.vue'
import styles from '../styles/PynAgentItem.module.scss'
import {
  AGENT_STATUS_LABELS,
  agentStatus,
  describeAgentAccess,
  describeAgentExpiry,
  describeAgentLocks,
  describeAgentRepos,
  describeAgentUse,
} from '../state/agent.state'
import type { AgentInfo } from '../types/agent.types'
import type { MyLock } from '../types/lock.types'

const props = defineProps<{
  agent: AgentInfo
  now?: Date
  busy?: boolean
  /** Shows Take over on the agent's locks. */
  takeable?: boolean
}>()
const emit = defineEmits<{
  revoke: [string]
  releaseLock: [MyLock]
  takeOver: [MyLock]
  releaseAll: []
}>()

const open = ref(false)
const id = useId()
const at = computed(() => props.now ?? new Date())
const status = computed(() => agentStatus(props.agent, at.value))
const ended = computed(() => status.value === 'expired' || status.value === 'revoked')
</script>

<template>
  <li :class="styles.item" :data-status="status">
    <div :class="styles.head">
      <strong :class="styles.name">{{ agent.name }}</strong>
      <span :class="[styles.status, styles[status]]">{{ AGENT_STATUS_LABELS[status] }}</span>
      <button
        v-if="!agent.revoked_at"
        type="button"
        :class="styles.revoke"
        :disabled="busy"
        :aria-label="`Revoke ${agent.name}`"
        @click="emit('revoke', agent.id)"
      >
        Revoke
      </button>
    </div>
    <dl :class="styles.facts">
      <div>
        <dt>Access</dt>
        <dd>{{ describeAgentAccess(agent) }}</dd>
      </div>
      <div>
        <dt>Repositories</dt>
        <dd>{{ describeAgentRepos(agent.repositories) }}</dd>
      </div>
      <div>
        <dt>Locks</dt>
        <dd>
          <button
            v-if="agent.locks.length"
            type="button"
            :class="styles.toggle"
            :aria-expanded="open"
            :aria-controls="id"
            @click="open = !open"
          >
            {{ describeAgentLocks(agent.locks.length) }}
          </button>
          <template v-else>{{ describeAgentLocks(0) }}</template>
        </dd>
      </div>
      <div>
        <dt>Last used</dt>
        <dd>{{ describeAgentUse(agent) }}</dd>
      </div>
      <div :class="ended && styles.ended">
        <dt>Expiry</dt>
        <dd>{{ describeAgentExpiry(agent, at) }}</dd>
      </div>
    </dl>
    <div v-if="open && agent.locks.length" :id="id" :class="styles.locks">
      <PynMyLocks
        :locks="agent.locks"
        :now="now"
        :busy="busy"
        :takeable="takeable"
        :agent="agent.name"
        @release="emit('releaseLock', $event)"
        @take-over="emit('takeOver', $event)"
        @release-all="emit('releaseAll')"
      />
    </div>
  </li>
</template>
