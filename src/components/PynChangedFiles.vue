<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import styles from '../styles/PynChangedFiles.module.scss'
import { useT } from '../state/i18n.state'
import type { Revision } from '../types/repo.types'

const STEP = 100

const props = defineProps<{
  /** One commit's revisions. */
  revisions: Revision[]
  /** Whether a revision shows its `rN`; omitted shows none. */
  showRevision?: (rev: Revision) => boolean
  /** More of this commit may follow on the next page. */
  hasMore?: boolean
  /** Files the commit changes, when `revisions` lists only the first of them. */
  total?: number
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ more: [] }>()
defineSlots<{ action?: (props: { rev: Revision }) => unknown }>()

const { t, n } = useT()
const filter = ref('')
const limit = ref(STEP)
const list = ref<HTMLElement>()
const matches = computed(() => {
  const needle = filter.value.trim().toLowerCase()
  return needle
    ? props.revisions.filter((r) => r.path.toLowerCase().includes(needle))
    : props.revisions
})
const shown = computed(() => matches.value.slice(0, limit.value))
const capped = computed(() => (props.total ?? 0) > props.revisions.length)
const searchable = computed(() => props.revisions.length > 10 || props.hasMore || capped.value)
watch(filter, () => (limit.value = STEP))

const revisionName = (rev: Revision) => `r${rev.id}`
// The button may go away, so focus moves to the first new row.
async function showMore() {
  const first = limit.value
  limit.value += STEP
  await nextTick()
  ;(list.value?.children[first] as HTMLElement | undefined)?.focus()
}
// aria-disabled, not disabled: a disabled button drops focus out of the dialog.
function loadMore() {
  if (!props.busy) emit('more')
}
watch(
  () => [props.revisions.length, props.hasMore],
  async ([count], [before]) => {
    const onMore = document.activeElement?.hasAttribute('data-more-files')
    if (!onMore || (count as number) <= (before as number)) return
    limit.value = Math.max(limit.value, count as number)
    await nextTick()
    ;(list.value?.children[before as number] as HTMLElement | undefined)?.focus()
  },
)
</script>

<template>
  <div :class="styles.files">
    <input
      v-if="searchable"
      v-model="filter"
      type="search"
      :class="styles.input"
      :placeholder="t('changedFiles.placeholder')"
      :aria-label="t('changedFiles.filter')"
      spellcheck="false"
    />
    <p v-if="searchable" :class="styles.count" role="status">
      {{
        capped
          ? t('changedFiles.countListed', { shown: n(shown.length), total: n(revisions.length) })
          : t('changedFiles.count', { shown: n(shown.length), total: n(revisions.length) })
      }}
      <template v-if="capped">
        {{ t('changedFiles.capped', { listed: n(revisions.length), total: n(total!) }) }}
      </template>
    </p>
    <ul ref="list" :class="styles.list" :aria-label="t('changedFiles.list')">
      <li v-for="rev in shown" :key="`${rev.id}:${rev.path}`" :class="styles.change" tabindex="-1">
        <span :class="styles.path">{{ rev.path }}</span>
        <code
          v-if="showRevision?.(rev)"
          :class="styles.rev"
          :title="t('changedFiles.revision', { id: rev.id ?? '' })"
          >{{ revisionName(rev) }}</code
        >
        <span v-if="rev.restored_from != null" :class="styles.pill">{{
          t('changedFiles.restoredFrom', { id: rev.restored_from })
        }}</span>
        <slot name="action" :rev="rev" />
      </li>
    </ul>
    <p v-if="!matches.length" :class="styles.count">
      {{ capped || hasMore ? t('changedFiles.noneListed') : t('changedFiles.none') }}
    </p>
    <button
      v-if="matches.length > shown.length"
      type="button"
      :class="styles.button"
      @click="showMore"
    >
      {{ t('changedFiles.showMore') }}
    </button>
    <template v-if="hasMore">
      <p :class="styles.count">{{ t('changedFiles.partial') }}</p>
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <button
        type="button"
        :class="styles.button"
        :aria-disabled="busy || undefined"
        data-more-files
        @click="loadMore"
      >
        {{ busy ? t('changedFiles.loading') : t('changedFiles.loadMore') }}
      </button>
    </template>
  </div>
</template>
