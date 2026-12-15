<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import PynPickerList from './PynPickerList.vue'
import styles from '../styles/PynRepoPicker.module.scss'
import { useT } from '../state/i18n.state'
import type { PickerOption, RepoOption } from '../types/picker-list.types'

const props = withDefaults(
  defineProps<{
    /** Repositories offered, as `owner/name` or with their marks. */
    repos: (string | RepoOption)[]
    /** Filter here; turn off when the page searches and passes the matches. */
    filter?: boolean
    /** More repositories exist than are loaded. */
    hasMore?: boolean
    loading?: boolean
    disabled?: boolean
  }>(),
  { filter: true },
)
const emit = defineEmits<{ search: [query: string]; more: [] }>()
const model = defineModel<string[]>({ default: () => [] })
const { t } = useT()

function visibilityLabel(v?: 'public' | 'private'): string | undefined {
  if (v === 'public') return t('repoPicker.public')
  return v === 'private' ? t('repoPicker.private') : undefined
}

const items = computed<RepoOption[]>(() =>
  props.repos.map((r) => (typeof r === 'string' ? { name: r } : r)),
)
const options = computed<PickerOption[]>(() =>
  items.value.map((r) => ({
    value: r.name,
    label: r.name,
    tag: visibilityLabel(r.visibility),
    note: r.note,
  })),
)
// Chosen repositories keep their marks when a search or page no longer lists them.
const known = reactive(new Map<string, RepoOption>())
watch(items, (list) => list.forEach((r) => known.set(r.name, r)), { immediate: true })
const picker = ref<InstanceType<typeof PynPickerList> | null>(null)

function remove(name: string) {
  model.value = model.value.filter((r) => r !== name)
  picker.value?.focus()
}
</script>

<template>
  <div :class="styles.picker">
    <PynPickerList
      ref="picker"
      v-model="model"
      :options="options"
      :label="t('repoPicker.button')"
      :search-label="t('repoPicker.search')"
      :list-label="t('repoPicker.list')"
      :no-results-label="t('repoPicker.none')"
      :more-label="t('repoPicker.more')"
      :loading-label="t('repoPicker.loading')"
      :filter="filter"
      :has-more="hasMore"
      :loading="loading"
      :disabled="disabled"
      @search="emit('search', $event)"
      @more="emit('more')"
    />
    <ul v-if="model.length" :class="styles.chips" :aria-label="t('repoPicker.chosen')">
      <li v-for="r in model" :key="r" :class="styles.chip" data-test="chip">
        <span :class="styles.name">{{ r }}</span>
        <span v-if="known.get(r)?.visibility" :class="styles.tag">{{
          visibilityLabel(known.get(r)?.visibility)
        }}</span>
        <small v-if="known.get(r)?.note" :class="styles.note">{{ known.get(r)!.note }}</small>
        <button
          type="button"
          :class="styles.remove"
          :aria-label="t('repoPicker.remove', { name: r })"
          :disabled="disabled"
          @click="remove(r)"
        >
          &times;
        </button>
      </li>
    </ul>
    <p v-else :class="styles.hint">{{ t('repoPicker.empty') }}</p>
  </div>
</template>
