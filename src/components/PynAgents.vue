<script setup lang="ts">
import { ref, watch } from 'vue'
import PynAgentForm from './PynAgentForm.vue'
import PynAgentItem from './PynAgentItem.vue'
import PynCommandBlock from './PynCommandBlock.vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynSecretReveal from './PynSecretReveal.vue'
import styles from '../styles/PynAgents.module.scss'
import { agentSetupLines } from '../state/agent.state'
import { pluralize } from '../utils/plural'
import type {
  AgentCreated,
  AgentForm,
  AgentFormErrors,
  AgentInfo,
  AgentRepo,
} from '../types/agent.types'
import type { MyLock } from '../types/lock.types'

const props = defineProps<{
  agents: AgentInfo[]
  /** Repositories the person may give an agent, with their own level in each. */
  repos: AgentRepo[]
  /** The token of an agent just created, shown once with its setup commands. */
  created?: AgentCreated
  now?: Date
  busy?: boolean
  /** Server refusals shown beside their field in the form. */
  errors?: AgentFormErrors
  error?: string
}>()

const emit = defineEmits<{
  create: [AgentForm]
  revoke: [string]
  releaseLock: [agent: string, lock: MyLock]
  releaseAll: [agent: string]
  dismiss: []
}>()

/** Add form open; Add agent shows while closed. A new `created` closes it. */
const adding = defineModel<boolean>('adding', { default: false })
const revoking = ref<AgentInfo>()

watch(
  () => props.created,
  (created) => {
    if (created) adding.value = false
  },
)

function revoke() {
  if (revoking.value) emit('revoke', revoking.value.id)
  revoking.value = undefined
}
</script>

<template>
  <section :class="styles.page">
    <h2 :class="styles.heading">Coding agents</h2>
    <p :class="styles.note">
      A coding agent works with a token and locks of its own, so one agent cannot overwrite what
      another holds. Each agent has only the access you give it, never more than you have.
    </p>

    <template v-if="created">
      <PynSecretReveal
        :secret="created.secret"
        message="Copy this agent's token now. It is shown once."
        @dismiss="emit('dismiss')"
      />
      <section :class="styles.setup" aria-labelledby="pyn-agent-setup">
        <h3 id="pyn-agent-setup" :class="styles.subheading">Set the agent up</h3>
        <PynCommandBlock :lines="agentSetupLines(created)" label="agent setup commands" />
      </section>
    </template>

    <ul v-if="agents.length" :class="styles.list" aria-label="Coding agents">
      <PynAgentItem
        v-for="a in agents"
        :key="a.id"
        :agent="a"
        :now="now"
        :busy="busy"
        @revoke="revoking = a"
        @release-lock="emit('releaseLock', a.id, $event)"
        @release-all="emit('releaseAll', a.id)"
      />
    </ul>
    <div v-else-if="!adding" :class="styles.empty">
      <p>
        No coding agents yet. Add one when you run a coding agent, so its locks stay apart from
        yours and from other agents'.
      </p>
      <button type="button" :class="styles.primary" @click="adding = true">Add agent</button>
    </div>

    <p v-if="error && !adding" :class="styles.error" role="alert">{{ error }}</p>
    <PynAgentForm
      v-if="adding"
      :repos="repos"
      :busy="busy"
      :errors="errors"
      :error="error"
      @submit="emit('create', $event)"
      @cancel="adding = false"
    />
    <button v-else-if="agents.length" type="button" :class="styles.primary" @click="adding = true">
      Add agent
    </button>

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
