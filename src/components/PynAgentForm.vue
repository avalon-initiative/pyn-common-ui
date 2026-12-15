<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, onMounted, reactive, ref, useId } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynPermissionFields from './PynPermissionFields.vue'
import PynRepoPicker from './PynRepoPicker.vue'
import styles from '../styles/PynAgentForm.module.scss'
import { useT } from '../state/i18n.state'
import {
  AGENT_ACCESS,
  AGENT_RESOURCES,
  agentExpiry,
  agentFormProblems,
  agentSummary,
  ceilingNotes,
  customPermissions,
  requestedLevel,
} from '../state/agent.state'
import { DEFAULT_EXPIRY, expiryPreview, TOKEN_EXPIRY_CHOICES } from '../state/token.state'
import type { AgentAccess, AgentForm, AgentFormErrors, AgentRepo } from '../types/agent.types'
import type { RepoOption } from '../types/picker-list.types'
import type { TokenLevel } from '../types/token.types'

const props = defineProps<{
  /** Repositories the person may give an agent, with their own level in each. */
  repos: AgentRepo[]
  /** ISO instant used to compute expiry dates; defaults to the current time. */
  now?: string
  busy?: boolean
  /** Server refusals shown beside their field, such as a name already in use. */
  errors?: AgentFormErrors
  error?: string
  /** More repositories exist than are loaded. */
  hasMoreRepos?: boolean
  loadingRepos?: boolean
}>()
const emit = defineEmits<{
  submit: [AgentForm]
  cancel: []
  'search-repos': [string]
  'more-repos': []
}>()
const { t } = useT()

const id = useId()
const form = reactive({
  name: '',
  mode: 'selected' as 'selected' | 'all',
  access: 'read' as AgentAccess,
  expiry: DEFAULT_EXPIRY,
  customDate: '',
})
const levels = ref<Record<string, TokenLevel | ''>>(
  Object.fromEntries(AGENT_RESOURCES.map((r) => [r.resource, ''])),
)
const selected = ref<string[]>([])

// The quick choices fill these permissions; changing them makes the choice Custom.
const PRESET_RESOURCES = ['contents', 'locks']
function presetLevels(level: TokenLevel): Record<string, TokenLevel | ''> {
  return Object.fromEntries(
    AGENT_RESOURCES.map((r) => [r.resource, PRESET_RESOURCES.includes(r.resource) ? level : '']),
  )
}
levels.value = presetLevels('read')
function chooseAccess(access: AgentAccess) {
  if (access === 'read' || access === 'write') levels.value = presetLevels(access)
}
function editLevels(next: Record<string, TokenLevel | ''>) {
  levels.value = next
  if (form.access === 'read' || form.access === 'write') form.access = 'custom'
}
const submitted = ref(false)
const confirming = ref(false)

const clock = computed(() => (props.now ? new Date(props.now) : new Date()))
const choice = computed(
  () => TOKEN_EXPIRY_CHOICES.find((c) => c.value === form.expiry) ?? TOKEN_EXPIRY_CHOICES[1]!,
)
const permissions = computed(() =>
  form.access === 'custom' ? customPermissions(levels.value) : [],
)
const expiresAt = computed(() =>
  agentExpiry(form.expiry, form.customDate, choice.value.days, clock.value),
)
const repoOptions = computed<RepoOption[]>(() => {
  const level = requestedLevel(form.access, permissions.value)
  const notes = ceilingNotes(
    props.repos,
    props.repos.map((r) => r.name),
    level,
  )
  return props.repos.map((r) => ({ name: r.name, visibility: r.visibility, note: notes[r.name] }))
})
const repositories = computed(() =>
  form.mode === 'all'
    ? { mode: 'all' as const }
    : { mode: 'selected' as const, repos: selected.value },
)
const problems = computed(() =>
  agentFormProblems({
    name: form.name,
    mode: form.mode,
    repos: selected.value,
    access: form.access,
    permissions: permissions.value,
    expiry: form.expiry,
    customDate: form.customDate,
    now: clock.value,
  }),
)
const fieldErrors = computed(() =>
  submitted.value ? { ...problems.value, ...props.errors } : (props.errors ?? {}),
)
const summary = computed(() =>
  agentSummary({
    name: form.name,
    access: form.access,
    repositories: repositories.value,
    permissions: permissions.value,
    expiresAt: expiresAt.value,
  }),
)

function send() {
  confirming.value = false
  const out: AgentForm = {
    name: form.name.trim(),
    repositories: repositories.value,
    access: form.access,
    permissions: permissions.value,
  }
  if (form.expiry === 'never') out.never = true
  else if (form.expiry !== DEFAULT_EXPIRY && expiresAt.value) out.expires_at = expiresAt.value
  emit('submit', out)
}

const nameField = ref<HTMLInputElement | null>(null)
const focus = () => nameField.value?.focus()
defineExpose({ focus })
onMounted(focus)

function submit() {
  submitted.value = true
  if (Object.keys(problems.value).length) return
  if (form.access === 'full') confirming.value = true
  else send()
}
</script>

<template>
  <form :class="styles.form" novalidate @submit.prevent="submit">
    <div :class="styles.field">
      <label :for="`${id}-name`">Agent name</label>
      <input
        :id="`${id}-name`"
        ref="nameField"
        v-model="form.name"
        :class="styles.input"
        placeholder="agent-1"
        autocomplete="off"
        :aria-invalid="fieldErrors.name ? 'true' : undefined"
        :aria-describedby="fieldErrors.name ? `${id}-name-error` : undefined"
      />
      <span v-if="fieldErrors.name" :id="`${id}-name-error`" :class="styles.message" role="alert">{{
        fieldErrors.name
      }}</span>
      <span v-else :class="styles.hint"
        >Names are private to you. Each agent gets locks of its own.</span
      >
    </div>

    <fieldset :class="styles.section" data-repositories>
      <legend :class="styles.title">{{ t('agentForm.repositories.title') }}</legend>
      <p :class="styles.hint">{{ t('agentForm.repositories.help') }}</p>
      <label :class="styles.choice">
        <input v-model="form.mode" type="radio" :name="`${id}-mode`" value="selected" />
        <span>Only the ones I choose<small>None are chosen at first.</small></span>
      </label>
      <PynRepoPicker
        v-if="form.mode === 'selected'"
        v-model="selected"
        :repos="repoOptions"
        :has-more="hasMoreRepos"
        :loading="loadingRepos"
        @search="emit('search-repos', $event)"
        @more="emit('more-repos')"
      />
      <label :class="styles.choice">
        <input v-model="form.mode" type="radio" :name="`${id}-mode`" value="all" />
        <span
          >All my repositories<small
            >Every repository you can use now, including ones you get later.</small
          ></span
        >
      </label>
      <p v-if="fieldErrors.repositories" :class="styles.message" role="alert">
        {{ fieldErrors.repositories }}
      </p>
    </fieldset>

    <fieldset :class="styles.section" data-access>
      <legend :class="styles.title">{{ t('agentForm.permissions.title') }}</legend>
      <p :class="styles.hint">{{ t('agentForm.permissions.help') }}</p>
      <label v-for="a in AGENT_ACCESS" :key="a.value" :class="styles.choice">
        <input
          v-model="form.access"
          type="radio"
          :name="`${id}-access`"
          :value="a.value"
          @change="chooseAccess(a.value)"
        />
        <span
          >{{ a.label }}<small>{{ a.help }}</small></span
        >
      </label>
      <PynPermissionFields
        v-if="form.access !== 'full'"
        :model-value="levels"
        :resources="AGENT_RESOURCES"
        @update:model-value="editLevels"
      />
      <div v-if="form.access === 'full'" :class="styles.warning" role="note" data-full-warning>
        <strong>Full access is powerful.</strong>
        <p>
          The agent can do all the daily work you can do in these repositories, such as change their
          settings and policy and release or take over other people's locks where you may. With all
          repositories it can also create repositories. Everything it does is done in your name.
        </p>
        <p>
          It can never delete, transfer or rename a repository or change who can see it, leave or
          change an organization, or manage people, tokens, agents or the server. It cannot change
          how you sign in, start an administrator session or delete your account.
        </p>
      </div>
      <p v-if="fieldErrors.access" :class="styles.message" role="alert">{{ fieldErrors.access }}</p>
    </fieldset>

    <div :class="styles.field">
      <label :for="`${id}-expiry`">Expiration</label>
      <select
        :id="`${id}-expiry`"
        v-model="form.expiry"
        :class="styles.input"
        :aria-invalid="fieldErrors.expiry ? 'true' : undefined"
      >
        <option v-for="c in TOKEN_EXPIRY_CHOICES" :key="c.value" :value="c.value">
          {{ c.label }}{{ expiryPreview(c, clock) ? ` (${expiryPreview(c, clock)})` : ''
          }}{{ c.value === DEFAULT_EXPIRY ? ' (default)' : '' }}
        </option>
      </select>
      <input
        v-if="form.expiry === 'custom'"
        v-model="form.customDate"
        type="date"
        :class="styles.input"
        aria-label="Expiration date"
      />
      <span v-if="fieldErrors.expiry" :class="styles.message" role="alert">{{
        fieldErrors.expiry
      }}</span>
      <span v-else-if="form.expiry === 'never'" :class="styles.hint">
        An agent that never expires works until you revoke it. Prefer an expiry.
      </span>
    </div>

    <p :class="styles.summary" data-summary>{{ summary }}</p>

    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div :class="styles.actions">
      <button type="submit" :class="styles.primary" :disabled="busy">Create agent</button>
      <button type="button" :class="styles.button" @click="emit('cancel')">Cancel</button>
    </div>

    <PynConfirmDialog
      :open="confirming"
      title="Give this agent full access?"
      confirm-label="Create with full access"
      danger
      :busy="busy"
      @confirm="send"
      @close="confirming = false"
    >
      <p>{{ summary }}</p>
      <p>
        It can do everything you can do there, and it keeps doing so until it expires or you revoke
        it.
      </p>
    </PynConfirmDialog>
  </form>
</template>
