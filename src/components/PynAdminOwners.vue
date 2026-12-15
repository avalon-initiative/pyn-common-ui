<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId, watch } from 'vue'
import PynConfirmDialog from './PynConfirmDialog.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynListSearch from './PynListSearch.vue'
import PynTextArea from './PynTextArea.vue'
import styles from '../styles/PynAdminOwners.module.scss'
import { useT } from '../state/i18n.state'
import {
  FREEZE_REASON_MAX,
  freezeReasonProblem,
  limitKeys,
  limitSource,
  parseCount,
} from '../state/owner-admin.state'
import { CAP_UNITS, capToBytes, splitCap } from '../state/usage.state'
import { formatBytes } from '../utils/bytes'
import { formatDateTime } from '../utils/datetime'
import type { AdminOwner, LimitKey, SetOwnerLimitsRequest } from '../types/owner-admin.types'
import type { Limits } from '../types/usage.types'

const props = defineProps<{
  /** The owner looked up; absent until a search finds one. */
  owner?: AdminOwner | null
  /** The server default limits, shown where an owner has none of its own. */
  defaults: Limits
  /** The name searched for that matched nothing. */
  notFound?: string
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{
  search: [name: string]
  /** Only the changed limit; `null` returns it to the server default. */
  setLimits: [owner: string, request: SetOwnerLimitsRequest]
  freeze: [owner: string, reason: string]
  unfreeze: [owner: string]
}>()
/** The search text. */
const query = defineModel<string>('query', { default: '' })

const { t, n } = useT()
const id = useId()
const editing = ref<LimitKey | null>(null)
const draft = reactive({ value: '' as string, unit: 'GB', tried: false })
const list = ref<HTMLElement | null>(null)
const dialog = ref<'freeze' | 'unfreeze' | null>(null)
const reason = ref('')
const freezeTried = ref(false)
const freezeHeading = ref<HTMLElement | null>(null)

const keys = computed(() => (props.owner ? limitKeys(props.owner.limits.kind) : []))
const frozen = computed(() => props.owner?.freeze.frozen ?? false)
const reasonProblem = computed(() => freezeReasonProblem(reason.value))
const reasonError = computed(() => {
  if (reasonProblem.value === 'long') return t('ownersAdmin.reasonLong', { max: FREEZE_REASON_MAX })
  return reasonProblem.value === 'empty' && freezeTried.value
    ? t('ownersAdmin.reasonEmpty')
    : undefined
})

watch(
  () => props.owner?.owner,
  () => {
    editing.value = null
    dialog.value = null
  },
)

function limitLabel(key: LimitKey): string {
  if (key === 'repositories') return t('ownersAdmin.limit.repositories')
  if (key === 'owned_orgs') return t('ownersAdmin.limit.owned_orgs')
  return key === 'members' ? t('ownersAdmin.limit.members') : t('ownersAdmin.limit.storage_bytes')
}

function show(value: number | null, key: LimitKey): string {
  if (value === null) return t('ownersAdmin.unlimited')
  return key === 'storage_bytes' ? formatBytes(value) : n(value)
}

function showDefault(key: LimitKey): string {
  return show(props.defaults[key] ?? null, key)
}

function search() {
  const name = query.value.trim()
  if (name) emit('search', name)
}

async function focusEdit(key: LimitKey) {
  await nextTick()
  list.value?.querySelector<HTMLElement>(`[data-limit="${key}"] [data-edit]`)?.focus()
}

async function focusFreeze() {
  await nextTick()
  freezeHeading.value?.focus()
}

function cancelEdit(key: LimitKey) {
  editing.value = null
  void focusEdit(key)
}

async function edit(key: LimitKey) {
  const current = props.owner?.limits.effective[key] ?? null
  editing.value = key
  draft.tried = false
  if (key === 'storage_bytes') {
    const cap = splitCap(current)
    draft.value = cap.value
    draft.unit = cap.unit
  } else draft.value = current === null ? '' : String(current)
  await nextTick()
  list.value?.querySelector<HTMLInputElement>('[data-limit-input]')?.focus()
}

function value(key: LimitKey): number | null {
  return key === 'storage_bytes' ? capToBytes(draft.value, draft.unit) : parseCount(draft.value)
}

function save(key: LimitKey) {
  draft.tried = true
  const next = value(key)
  if (next === null || !props.owner) return
  emit('setLimits', props.owner.owner, { [key]: next })
  cancelEdit(key)
}

function clear(key: LimitKey) {
  if (!props.owner) return
  emit('setLimits', props.owner.owner, { [key]: null })
  cancelEdit(key)
}

function openFreeze() {
  reason.value = props.owner?.freeze.reason ?? ''
  freezeTried.value = false
  dialog.value = 'freeze'
}

function confirmFreeze() {
  freezeTried.value = true
  if (reasonProblem.value || !props.owner) return
  emit('freeze', props.owner.owner, reason.value.trim())
  dialog.value = null
  void focusFreeze()
}

function confirmUnfreeze() {
  if (props.owner) emit('unfreeze', props.owner.owner)
  dialog.value = null
  void focusFreeze()
}
</script>

<template>
  <section :class="styles.page">
    <p :class="styles.intro">{{ t('ownersAdmin.intro') }}</p>
    <form :class="styles.search" role="search" @submit.prevent="search">
      <PynListSearch
        v-model="query"
        :label="t('ownersAdmin.searchLabel')"
        :placeholder="t('ownersAdmin.searchPlaceholder')"
      />
      <button type="submit" :class="styles.primary" :disabled="busy || !query.trim()">
        {{ t('ownersAdmin.search') }}
      </button>
    </form>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <p v-if="notFound && !owner" :class="styles.error" role="alert" data-not-found>
      {{ t('ownersAdmin.notFound', { name: notFound }) }}
    </p>

    <template v-if="owner">
      <header :class="styles.owner">
        <h2 :class="styles.name">{{ owner.owner }}</h2>
        <span :class="styles.kind" data-kind>{{
          owner.limits.kind === 'org' ? t('ownersAdmin.kindOrg') : t('ownersAdmin.kindUser')
        }}</span>
        <span v-if="frozen" :class="styles.frozenLabel" data-frozen-label>{{
          t('ownersAdmin.frozenState')
        }}</span>
      </header>

      <section :aria-labelledby="`${id}-limits`" :class="styles.section">
        <h3 :id="`${id}-limits`" :class="styles.heading">{{ t('ownersAdmin.limitsTitle') }}</h3>
        <p :class="styles.note">{{ t('ownersAdmin.limitsIntro') }}</p>
        <ul
          ref="list"
          :class="styles.list"
          :aria-label="t('ownersAdmin.limitsLabel', { owner: owner.owner })"
        >
          <li v-for="key in keys" :key="key" :class="styles.item" :data-limit="key">
            <div :class="styles.what">
              <span :class="styles.label">{{ limitLabel(key) }}</span>
              <template v-if="editing !== key">
                <span :class="styles.value" data-value>{{
                  show(owner.limits.effective[key] ?? null, key)
                }}</span>
                <span
                  :class="[
                    styles.source,
                    limitSource(owner.limits.own, key) === 'own' && styles.own,
                  ]"
                  data-source
                  >{{
                    limitSource(owner.limits.own, key) === 'own'
                      ? t('ownersAdmin.sourceOwn')
                      : t('ownersAdmin.sourceDefaultValue', { value: showDefault(key) })
                  }}</span
                >
              </template>
            </div>
            <form
              v-if="editing === key"
              :class="styles.edit"
              novalidate
              @submit.prevent="save(key)"
            >
              <input
                v-model="draft.value"
                :class="styles.input"
                type="number"
                min="0"
                step="1"
                inputmode="numeric"
                :aria-label="t('ownersAdmin.valueLabel', { limit: limitLabel(key) })"
                :aria-invalid="draft.tried && value(key) === null ? 'true' : undefined"
                :aria-describedby="draft.tried && value(key) === null ? `${id}-${key}` : undefined"
                :disabled="busy"
                data-limit-input
              />
              <select
                v-if="key === 'storage_bytes'"
                v-model="draft.unit"
                :class="styles.input"
                :aria-label="t('ownersAdmin.unitLabel')"
                :disabled="busy"
              >
                <option v-for="u in CAP_UNITS" :key="u.label" :value="u.label">
                  {{ u.label }}
                </option>
              </select>
              <button type="submit" :class="styles.primary" :disabled="busy">
                {{ t('ownersAdmin.save') }}
              </button>
              <button type="button" :class="styles.cancel" @click="cancelEdit(key)">
                {{ t('ownersAdmin.cancel') }}
              </button>
              <span
                v-if="draft.tried && value(key) === null"
                role="alert"
                :id="`${id}-${key}`"
                :class="styles.message"
                >{{ t('ownersAdmin.invalid') }}</span
              >
            </form>
            <div v-else :class="styles.rowActions">
              <button
                type="button"
                :class="styles.cancel"
                :disabled="busy"
                :aria-label="
                  t('ownersAdmin.editLimit', {
                    limit: limitLabel(key),
                    owner: owner.owner,
                  })
                "
                data-edit
                @click="edit(key)"
              >
                {{ t('ownersAdmin.edit') }}
              </button>
              <button
                v-if="limitSource(owner.limits.own, key) === 'own'"
                type="button"
                :class="styles.cancel"
                :disabled="busy"
                :aria-label="
                  t('ownersAdmin.useDefaultLimit', {
                    limit: limitLabel(key),
                    owner: owner.owner,
                    value: showDefault(key),
                  })
                "
                data-clear
                @click="clear(key)"
              >
                {{ t('ownersAdmin.useDefault', { value: showDefault(key) }) }}
              </button>
            </div>
          </li>
        </ul>
      </section>

      <section :aria-labelledby="`${id}-freeze`" :class="styles.section">
        <h3 :id="`${id}-freeze`" ref="freezeHeading" tabindex="-1" :class="styles.heading">
          {{ t('ownersAdmin.freezeTitle') }}
        </h3>
        <div :class="styles.card" data-freeze>
          <template v-if="frozen">
            <p :class="styles.state">
              <strong>{{ t('ownersAdmin.frozenState') }}</strong>
              <template v-if="owner.freeze.frozen_at">
                ·
                <time :datetime="owner.freeze.frozen_at">{{
                  t('ownersAdmin.frozenSince', { date: formatDateTime(owner.freeze.frozen_at) })
                }}</time></template
              >
            </p>
            <p :class="styles.reason" data-reason>
              <span :class="styles.reasonHeading">{{ t('ownersAdmin.reasonHeading') }}</span>
              {{ owner.freeze.reason }}
            </p>
            <p :class="styles.note">{{ t('ownersAdmin.frozenNote', { owner: owner.owner }) }}</p>
            <div :class="styles.actions">
              <button
                type="button"
                :class="styles.cancel"
                :disabled="busy"
                data-refreeze
                @click="openFreeze"
              >
                {{ t('ownersAdmin.refreeze') }}
              </button>
              <button
                type="button"
                :class="styles.primary"
                :disabled="busy"
                data-unfreeze
                @click="dialog = 'unfreeze'"
              >
                {{ t('ownersAdmin.unfreeze') }}
              </button>
            </div>
          </template>
          <template v-else>
            <p :class="styles.state">{{ t('ownersAdmin.notFrozen', { owner: owner.owner }) }}</p>
            <div :class="styles.actions">
              <button
                type="button"
                :class="styles.danger"
                :disabled="busy"
                data-freeze-open
                @click="openFreeze"
              >
                {{ t('ownersAdmin.freeze') }}
              </button>
            </div>
          </template>
        </div>
      </section>

      <PynConfirmDialog
        :open="dialog === 'freeze'"
        :title="
          frozen
            ? t('ownersAdmin.refreezeDialog', { owner: owner.owner })
            : t('ownersAdmin.freezeDialog', { owner: owner.owner })
        "
        :confirm-label="frozen ? t('ownersAdmin.refreezeConfirm') : t('ownersAdmin.freezeConfirm')"
        :cancel-label="t('ownersAdmin.cancel')"
        danger
        :confirm-disabled="reasonProblem === 'long'"
        :busy="busy"
        @confirm="confirmFreeze"
        @close="dialog = null"
      >
        <p>{{ t('ownersAdmin.freezeBody', { owner: owner.owner }) }}</p>
        <PynTextArea
          v-model="reason"
          :label="t('ownersAdmin.reasonLabel')"
          :help="t('ownersAdmin.reasonHelp', { owner: owner.owner })"
          :error="reasonError"
          :rows="4"
          required
          data-freeze-reason
        />
      </PynConfirmDialog>
      <PynConfirmDialog
        :open="dialog === 'unfreeze'"
        :title="t('ownersAdmin.unfreezeDialog', { owner: owner.owner })"
        :confirm-label="t('ownersAdmin.unfreezeConfirm')"
        :cancel-label="t('ownersAdmin.cancel')"
        :busy="busy"
        @confirm="confirmUnfreeze"
        @close="dialog = null"
      >
        <p>{{ t('ownersAdmin.unfreezeBody', { owner: owner.owner }) }}</p>
      </PynConfirmDialog>
    </template>
    <PynEmptyState
      v-else-if="!notFound"
      compact
      :heading-level="3"
      :title="t('ownersAdmin.title')"
      :description="t('ownersAdmin.empty')"
    />
  </section>
</template>
