<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import PynPickerList from './PynPickerList.vue'
import styles from '../styles/PynPermissionFields.module.scss'
import { useT } from '../state/i18n.state'
import { levelLabel, scopeLabel } from '../state/token.state'
import type { PickerOption } from '../types/picker-list.types'
import type { TokenLevel, TokenResource, TokenScope } from '../types/token.types'

const props = defineProps<{
  /** The permissions on offer; metadata is always read and never listed. */
  resources: TokenResource[]
  disabled?: boolean
}>()
/** The chosen level by resource; an empty string is not added. */
const levels = defineModel<Record<string, TokenLevel | ''>>({ required: true })
const { t } = useT()

const id = useId()
const offered = computed(() => props.resources.filter((r) => r.resource !== 'metadata'))
const groups = computed(() => {
  const scopes: TokenScope[] = []
  for (const r of offered.value) if (!scopes.includes(r.scope)) scopes.push(r.scope)
  return scopes.map((scope) => ({
    scope,
    resources: offered.value.filter((r) => r.scope === scope),
  }))
})
const picked = ref<TokenScope>()
const current = computed(
  () => groups.value.find((g) => g.scope === picked.value) ?? groups.value[0],
)
const countOf = (g: { resources: TokenResource[] }) =>
  g.resources.filter((r) => levels.value[r.resource]).length
const rows = computed(() => current.value?.resources.filter((r) => levels.value[r.resource]) ?? [])
const options = computed<PickerOption[]>(() =>
  (current.value?.resources ?? []).map((r) => ({
    value: r.resource,
    label: r.label,
    description: r.description,
  })),
)
const chosen = computed(() => rows.value.map((r) => r.resource))
const hasRepository = computed(() => current.value?.scope === 'repository')
const tabs = ref<HTMLElement | null>(null)
const adder = ref<InstanceType<typeof PynPickerList> | null>(null)

function setChosen(next: string[]) {
  const out = { ...levels.value }
  for (const r of current.value?.resources ?? [])
    out[r.resource] = next.includes(r.resource)
      ? levels.value[r.resource] || (r.levels[0] ?? 'read')
      : ''
  levels.value = out
}

function setLevel(resource: string, level: string) {
  levels.value = { ...levels.value, [resource]: level as TokenLevel }
}

function remove(resource: string) {
  levels.value = { ...levels.value, [resource]: '' }
  adder.value?.focus()
}

function tabKey(e: KeyboardEvent, i: number) {
  const n = groups.value.length
  const to =
    e.key === 'ArrowRight'
      ? (i + 1) % n
      : e.key === 'ArrowLeft'
        ? (i - 1 + n) % n
        : e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? n - 1
            : -1
  if (to < 0) return
  e.preventDefault()
  picked.value = groups.value[to]!.scope
  void nextTick(() => tabs.value?.querySelectorAll<HTMLElement>('[role=tab]')[to]?.focus())
}
</script>

<template>
  <div :class="styles.fields">
    <div
      v-if="groups.length > 1"
      ref="tabs"
      :class="styles.tabs"
      role="tablist"
      :aria-label="t('permissionFields.tabs')"
    >
      <button
        v-for="(g, i) in groups"
        :id="`${id}-tab-${g.scope}`"
        :key="g.scope"
        type="button"
        role="tab"
        :class="styles.tab"
        :aria-selected="g.scope === current?.scope"
        :aria-controls="`${id}-panel`"
        :tabindex="g.scope === current?.scope ? 0 : -1"
        @click="picked = g.scope"
        @keydown="tabKey($event, i)"
      >
        {{
          t('permissionFields.tab', {
            label: scopeLabel(g.scope),
            count: countOf(g),
          })
        }}
      </button>
    </div>
    <div
      :id="`${id}-panel`"
      :class="styles.panel"
      :role="groups.length > 1 ? 'tabpanel' : undefined"
      :aria-labelledby="groups.length > 1 && current ? `${id}-tab-${current.scope}` : undefined"
    >
      <PynPickerList
        v-if="current"
        ref="adder"
        :model-value="chosen"
        :options="options"
        :label="t('permissionFields.add')"
        :search-label="t('permissionFields.search')"
        :list-label="t('permissionFields.list')"
        :no-results-label="t('permissionFields.none')"
        :disabled="disabled"
        @update:model-value="setChosen"
      />
      <p v-if="hasRepository" :class="styles.hint">{{ t('permissionFields.metadata') }}</p>
      <ul v-if="rows.length" :class="styles.rows" :aria-label="t('permissionFields.list')">
        <li v-for="r in rows" :key="r.resource" :class="styles.row" data-test="permission">
          <span :class="styles.text">
            <strong :class="styles.name">{{ r.label }}</strong>
            <span :class="styles.description">{{ r.description }}</span>
          </span>
          <select
            v-if="r.levels.length > 1"
            :class="styles.level"
            :aria-label="t('permissionFields.level', { name: r.label })"
            :value="levels[r.resource]"
            :disabled="disabled"
            @change="setLevel(r.resource, ($event.target as HTMLSelectElement).value)"
          >
            <option v-for="l in r.levels" :key="l" :value="l">
              {{ levelLabel(l) }}
            </option>
          </select>
          <span v-else :class="styles.fixed">{{ levelLabel(r.levels[0] ?? 'read') }}</span>
          <button
            type="button"
            :class="styles.remove"
            :aria-label="t('permissionFields.remove', { name: r.label })"
            :disabled="disabled"
            @click="remove(r.resource)"
          >
            &times;
          </button>
        </li>
      </ul>
      <p v-else-if="current" :class="styles.hint">{{ t('permissionFields.empty') }}</p>
    </div>
  </div>
</template>
