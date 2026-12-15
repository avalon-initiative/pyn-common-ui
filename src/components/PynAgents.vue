<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, ref, watch } from 'vue'
import PynAgentItem from './PynAgentItem.vue'
import PynButton from './PynButton.vue'
import PynCommandBlock from './PynCommandBlock.vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynFolded from './PynFolded.vue'
import PynSecretReveal from './PynSecretReveal.vue'
import styles from '../styles/PynAgents.module.scss'
import { agentSetupLines, agentStatus } from '../state/agent.state'
import { useT } from '../state/i18n.state'
import { pluralize } from '../utils/plural'
import type { AgentCreated, AgentInfo } from '../types/agent.types'
import type { MyLock } from '../types/lock.types'

const props = defineProps<{
  agents: AgentInfo[]
  /** The token of an agent just created, shown once with its setup commands. */
  created?: AgentCreated
  now?: Date
  busy?: boolean
  /** Shows Take over on each agent's locks. */
  takeable?: boolean
  /** Link to the page that adds an agent; without it the button only emits `add`. */
  addHref?: string
  /** Link to the tokens page, shown in the introduction. */
  tokensHref?: string
  error?: string
}>()

const emit = defineEmits<{
  add: []
  revoke: [string]
  releaseLock: [agent: string, lock: MyLock]
  takeOver: [agent: string, lock: MyLock]
  releaseAll: [agent: string]
  dismiss: []
}>()

const { t } = useT()
const revoking = ref<AgentInfo>()
const token = ref<HTMLElement | null>(null)

const live = computed(() => {
  const at = props.now ?? new Date()
  return props.agents.filter((a) => !['expired', 'revoked'].includes(agentStatus(a, at)))
})
const ended = computed(() => props.agents.filter((a) => !live.value.includes(a)))

watch(
  () => props.created,
  async (created) => {
    if (!created) return
    await nextTick()
    token.value?.focus()
  },
)

function revoke() {
  if (revoking.value) emit('revoke', revoking.value.id)
  revoking.value = undefined
}
</script>

<template>
  <section :class="styles.page">
    <div :class="styles.head">
      <h2 :class="styles.heading">Coding Agents</h2>
      <PynButton v-if="!created" :label="t('agents.add')" :href="addHref" @click="emit('add')" />
    </div>
    <p :class="styles.note">
      A coding agent works with a token and locks of its own, so one agent cannot overwrite what
      another holds. Each agent has only the access you give it, never more than you have.
      <a v-if="tokensHref" :href="tokensHref" :class="styles.link" data-tokens-link
        >Personal access tokens</a
      >
    </p>

    <template v-if="created">
      <div ref="token" tabindex="-1" :class="styles.token">
        <PynSecretReveal
          :secret="created.secret"
          message="Copy this agent's token now. It is shown once."
          @dismiss="emit('dismiss')"
        />
      </div>
      <section :class="styles.setup" aria-labelledby="pyn-agent-setup">
        <h3 id="pyn-agent-setup" :class="styles.subheading">Set the Agent Up</h3>
        <PynCommandBlock :lines="agentSetupLines(created)" label="agent setup commands" />
      </section>
    </template>

    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>

    <ul v-if="live.length" :class="styles.list" aria-label="Coding agents">
      <PynAgentItem
        v-for="a in live"
        :key="a.id"
        :agent="a"
        :now="now"
        :busy="busy"
        :takeable="takeable"
        @revoke="revoking = a"
        @release-lock="emit('releaseLock', a.id, $event)"
        @take-over="emit('takeOver', a.id, $event)"
        @release-all="emit('releaseAll', a.id)"
      />
    </ul>
    <p v-else-if="!created" :class="styles.empty">{{ t('agents.empty') }}</p>
    <PynFolded :count="ended.length">
      <ul :class="styles.list" aria-label="Revoked and expired coding agents">
        <PynAgentItem
          v-for="a in ended"
          :key="a.id"
          :agent="a"
          :now="now"
          :busy="busy"
          :takeable="takeable"
          @revoke="revoking = a"
          @release-lock="emit('releaseLock', a.id, $event)"
          @take-over="emit('takeOver', a.id, $event)"
          @release-all="emit('releaseAll', a.id)"
        />
      </ul>
    </PynFolded>

    <PynConfirmDialog
      :open="!!revoking"
      :title="`Revoke ${revoking?.name ?? 'agent'}?`"
      confirm-label="Revoke agent"
      danger
      :busy="busy"
      @confirm="revoke"
      @close="revoking = undefined"
    >
      <p>
        The agent stops working at once<template v-if="revoking?.locks.length">
          and its {{ pluralize(revoking.locks.length, 'lock') }}
          {{ revoking.locks.length === 1 ? 'is' : 'are' }} released</template
        ><template v-else>. It holds no locks</template>.
      </p>
    </PynConfirmDialog>
  </section>
</template>
