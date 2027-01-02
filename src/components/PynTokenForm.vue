<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, reactive, ref, useId, watch } from 'vue'
import PynDateField from './PynDateField.vue'
import PynPermissionFields from './PynPermissionFields.vue'
import PynRepoPicker from './PynRepoPicker.vue'
import styles from '../styles/PynTokenForm.module.scss'
import { useDirty } from '../state/dirty.state'
import { useT } from '../state/i18n.state'
import {
  availableResources,
  buildPermissions,
  choiceExpiry,
  DEFAULT_EXPIRY,
  expiryPreview,
  TOKEN_EXPIRY_CHOICES,
  TOKEN_RESOURCES,
  tokenFormProblem,
  tokenSummary,
} from '../state/token.state'
import type { RepoOption } from '../types/picker-list.types'
import type { TokenAccessMode, TokenForm, TokenLevel, TokenOwnerOption } from '../types/token.types'

const props = defineProps<{
  /** The account and the organizations the creator belongs to; the first is the default. */
  owners: TokenOwnerOption[]
  /** Repositories of the chosen owner, offered by the picker for `selected` access. */
  repos: (string | RepoOption)[]
  /** More repositories exist than are loaded. */
  hasMoreRepos?: boolean
  loadingRepos?: boolean
  /** ISO instant used to compute expiry dates; defaults to the current time. */
  now?: string
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{
  submit: [TokenForm]
  cancel: []
  'owner-change': [string]
  'search-repos': [string]
  'more-repos': []
  dirty: [boolean]
}>()
const { t, locale } = useT()

const id = useId()
const form = reactive({
  name: '',
  description: '',
  owner: props.owners[0]?.name ?? '',
  expiry: DEFAULT_EXPIRY,
  customDate: '',
  mode: 'public' as TokenAccessMode,
})
const levels = ref<Record<string, TokenLevel | ''>>(
  Object.fromEntries(TOKEN_RESOURCES.map((r) => [r.resource, ''])),
)
const selected = ref<string[]>([])
const submitted = ref(false)
useDirty(
  () => [form, levels.value, selected.value],
  (d) => emit('dirty', d),
)

const clock = computed(() => (props.now ? new Date(props.now) : new Date()))
const kind = computed(() => props.owners.find((o) => o.name === form.owner)?.kind ?? 'account')
const resources = computed(() => availableResources(kind.value, form.mode))
const choice = computed(
  () => TOKEN_EXPIRY_CHOICES.find((c) => c.value === form.expiry) ?? TOKEN_EXPIRY_CHOICES[1],
)
const permissions = computed(() => buildPermissions(levels.value, kind.value, form.mode))
const expiresAt = computed(() =>
  choiceExpiry(form.expiry, form.customDate, choice.value?.days, clock.value),
)
const summary = computed(() =>
  tokenSummary({
    owner: form.owner,
    kind: kind.value,
    mode: form.mode,
    repos: selected.value,
    permissions: permissions.value,
    expiresAt: expiresAt.value,
    locale: locale.value,
  }),
)
const problem = computed(() =>
  tokenFormProblem({
    name: form.name,
    expiry: form.expiry,
    customDate: form.customDate,
    now: clock.value,
    mode: form.mode,
    repos: selected.value,
    permissions: permissions.value,
  }),
)

watch(
  () => form.owner,
  (owner) => {
    selected.value = []
    for (const k of Object.keys(levels.value)) levels.value[k] = ''
    emit('owner-change', owner)
  },
)

function submit() {
  submitted.value = true
  if (problem.value) return
  const out: TokenForm = {
    name: form.name.trim(),
    owner: form.owner,
    repository_access:
      form.mode === 'selected' ? { mode: 'selected', repos: selected.value } : { mode: form.mode },
    permissions: permissions.value,
  }
  if (form.description.trim()) out.description = form.description.trim()
  if (form.expiry === 'never') out.never = true
  else if (form.expiry !== DEFAULT_EXPIRY && expiresAt.value) out.expires_at = expiresAt.value
  emit('submit', out)
}
</script>

<template>
  <form :class="styles.form" novalidate @submit.prevent="submit">
    <label :class="styles.field"
      >Token name
      <input v-model="form.name" :class="styles.input" placeholder="ci" required />
    </label>
    <label :class="styles.field"
      >Description (optional)
      <textarea v-model="form.description" :class="styles.input" rows="2" />
    </label>

    <label :class="styles.field"
      >Resource owner
      <select v-model="form.owner" :class="styles.input">
        <option v-for="o in owners" :key="o.name" :value="o.name">
          {{ o.name }}{{ o.kind === 'account' ? ' (you)' : '' }}
        </option>
      </select>
      <span :class="styles.hint">
        {{
          kind === 'org'
            ? 'The token acts only on this organization and the repositories it owns, within your role there.'
            : 'The token acts only on your account and the repositories you own, within your role.'
        }}
      </span>
    </label>

    <div :class="styles.field">
      <label :for="`${id}-expiry`">Expiration</label>
      <select :id="`${id}-expiry`" v-model="form.expiry" :class="styles.input">
        <option v-for="c in TOKEN_EXPIRY_CHOICES" :key="c.value" :value="c.value">
          {{ c.label }}{{ expiryPreview(c, clock) ? ` (${expiryPreview(c, clock)})` : ''
          }}{{ c.value === DEFAULT_EXPIRY ? ' (default)' : '' }}
        </option>
      </select>
      <PynDateField
        v-if="form.expiry === 'custom'"
        v-model="form.customDate"
        label="Expiration date"
        hide-label
        :now="clock"
      />
      <span v-if="form.expiry === 'never'" :class="styles.warning" role="note">
        A token that never expires stays valid until you revoke it. Prefer an expiry.
      </span>
      <span v-else-if="expiryPreview(choice, clock)" :class="styles.hint">
        Expires {{ expiryPreview(choice, clock) }}.
      </span>
    </div>

    <fieldset :class="styles.section">
      <legend :class="styles.title">{{ t('tokenForm.repositories.title') }}</legend>
      <p :class="styles.hint">{{ t('tokenForm.repositories.help') }}</p>
      <label :class="styles.choice">
        <input v-model="form.mode" type="radio" :name="`${id}-mode`" value="public" />
        <span>Public repositories<small>Read-only access to public repositories.</small></span>
      </label>
      <label :class="styles.choice">
        <input v-model="form.mode" type="radio" :name="`${id}-mode`" value="all" />
        <span>All repositories<small>Every repository the owner has now and later.</small></span>
      </label>
      <label :class="styles.choice">
        <input v-model="form.mode" type="radio" :name="`${id}-mode`" value="selected" />
        <span>Only select repositories<small>The ones you pick below.</small></span>
      </label>

      <PynRepoPicker
        v-if="form.mode === 'selected'"
        :key="form.owner"
        v-model="selected"
        :repos="repos"
        :has-more="hasMoreRepos"
        :loading="loadingRepos"
        @search="emit('search-repos', $event)"
        @more="emit('more-repos')"
      />
    </fieldset>

    <section :class="styles.section" :aria-labelledby="`${id}-permissions`">
      <h3 :id="`${id}-permissions`" :class="styles.title">
        {{ t('tokenForm.permissions.title') }}
      </h3>
      <p :class="styles.hint">{{ t('tokenForm.permissions.help') }}</p>
      <p v-if="form.mode === 'public'" :class="styles.hint">
        {{ t('tokenForm.permissions.public') }}
      </p>
      <PynPermissionFields v-model="levels" :resources="resources" />
    </section>

    <p :class="styles.summary" data-summary>{{ summary }}</p>

    <p v-if="submitted && problem" :class="styles.message" role="alert">{{ problem }}</p>
    <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div :class="styles.actions">
      <button type="submit" :class="styles.primary" :disabled="busy">Generate token</button>
      <button type="button" :class="styles.button" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>
