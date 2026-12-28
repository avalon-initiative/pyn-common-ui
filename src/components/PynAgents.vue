<script setup lang="ts">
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
      <h2 :class="styles.heading">{{ t('agents.title') }}</h2>
      <PynButton v-if="!created" :label="t('agents.add')" :href="addHref" @click="emit('add')" />
    </div>
    <p :class="styles.note">
      {{ t('agents.intro') }}
      <a v-if="tokensHref" :href="tokensHref" :class="styles.link" data-tokens-link>{{
        t('agents.tokensLink')
      }}</a>
    </p>

    <template v-if="created">
      <div ref="token" tabindex="-1" :class="styles.token">
        <PynSecretReveal
          :secret="created.secret"
          :message="t('agents.secretMessage')"
          :copy-name="t('agents.secretCopyName')"
          @dismiss="emit('dismiss')"
        />
      </div>
      <section :class="styles.setup" aria-labelledby="pyn-agent-setup">
        <h3 id="pyn-agent-setup" :class="styles.subheading">{{ t('agents.setupTitle') }}</h3>
        <PynCommandBlock :lines="agentSetupLines(created)" :label="t('agents.setupLabel')" />
      </section>
    </template>

    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>

    <ul v-if="live.length" :class="styles.list" :aria-label="t('agents.listLabel')">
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
      <ul :class="styles.list" :aria-label="t('agents.endedLabel')">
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
      :title="t('agents.revokeTitle', { name: revoking?.name ?? t('agents.revokeFallback') })"
      :confirm-label="t('agents.revokeConfirm')"
      danger
      :busy="busy"
      @confirm="revoke"
      @close="revoking = undefined"
    >
      <p>
        {{ t('agents.revokeBody')
        }}<template v-if="revoking?.locks.length">
          {{
            t('agents.revokeLocks', { count: revoking.locks.length }, revoking.locks.length)
          }}</template
        ><template v-else>{{ t('agents.revokeNoLocks') }}</template
        >.
      </p>
    </PynConfirmDialog>
  </section>
</template>
