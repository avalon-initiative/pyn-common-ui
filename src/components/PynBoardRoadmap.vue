<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PynBoardTableTitle from './PynBoardTableTitle.vue'
import PynLoading from './PynLoading.vue'
import PynLoadMore from './PynLoadMore.vue'
import styles from '../styles/PynBoardRoadmap.module.scss'
import { timeline } from '../state/board-roadmap.state'
import { emptyView, groupRows, sortRows, valuesOf } from '../state/board-table.state'
import { useT } from '../state/i18n.state'
import { pynLocale } from '../state/locale.state'
import { localDay } from '../state/sprint.state'
import { formatDate } from '../utils/datetime'
import type { BoardField, BoardTableRow, BoardTableView } from '../types/board-table.types'
import type { RoadmapSprint } from '../types/board-roadmap.types'

const props = defineProps<{
  rows: BoardTableRow[]
  sprints: RoadmapSprint[]
  /** Needed to sort or group by a field. */
  fields?: BoardField[]
  /** The table's view; only `sort` and `group` apply. */
  view?: BoardTableView
  /** The key in `values` holding a row's sprint number; `sprint` when left out. */
  sprintField?: string
  /** `YYYY-MM-DD`; the viewer's date when left out. */
  today?: string
  loading?: boolean
  /** Why the rows could not be loaded. */
  error?: string
  hasMore?: boolean
  loadingMore?: boolean
}>()
const emit = defineEmits<{ open: [id: string]; loadMore: [] }>()
const { t } = useT()

const now = computed(() => props.today ?? localDay(new Date()))
const line = computed(() => timeline(props.sprints, now.value))
const groups = computed(() => {
  const view = props.view ?? emptyView()
  const fields = props.fields ?? []
  const field = fields.find((f) => f.key === view.group)
  const rows = sortRows(props.rows, fields, view.sort)
  return groupRows(rows, field, t('boardTable.noGroup', { field: field?.name ?? '' }))
})
const lanes = computed(() => {
  const key = { key: props.sprintField ?? 'sprint', name: '', type: 'single' as const }
  const columns = new Map(line.value.columns.map((c) => [String(c.number), c]))
  return groups.value.map((g) => ({
    ...g,
    rows: g.rows.map((row) => ({ row, bar: columns.get(valuesOf(key, row)[0] ?? '') })),
  }))
})

const scroller = ref<HTMLElement>()
let placed: HTMLElement | undefined
// Once per table, so later pages and sprint edits leave the reader's position alone.
watch(
  [scroller, () => line.value.columns.length],
  ([el, columns]) => {
    if (!el || !columns || el === placed) return
    placed = el
    const items = el.querySelector('th')?.offsetWidth ?? 0
    const at = (line.value.focus / 100) * (el.scrollWidth - items)
    el.scrollLeft = Math.max(0, at - (el.clientWidth - items) / 3)
  },
  { flush: 'post' },
)

const dates = (s: { title: string; startsOn: string; endsOn: string }) => ({
  title: s.title,
  start: formatDate(s.startsOn, 'UTC'),
  end: formatDate(s.endsOn, 'UTC'),
})
const short = (iso: string) =>
  new Intl.DateTimeFormat(pynLocale().value, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso))
const place = (left: number, width?: number) => ({
  left: `${left}%`,
  width: width === undefined ? undefined : `${width}%`,
})
</script>

<template>
  <div :class="styles.root">
    <p v-if="error" :class="styles.failed" role="alert">{{ error }}</p>
    <PynLoading v-else-if="loading" :label="t('boardRoadmap.loading')" variant="block" />
    <template v-else>
      <div
        ref="scroller"
        :class="styles.scroll"
        role="region"
        :aria-label="t('boardRoadmap.region')"
        tabindex="0"
      >
        <table
          :class="styles.table"
          :style="{ '--timeline': `${line.rem}rem` }"
          :aria-label="t('boardRoadmap.region')"
        >
          <colgroup>
            <col :class="styles.items" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" rowspan="2" :class="styles.item">{{ t('boardRoadmap.item') }}</th>
              <th scope="col" :class="styles.name">
                <span :class="styles.hidden">{{ t('boardRoadmap.timeline') }}</span>
              </th>
            </tr>
            <tr>
              <td>
                <div :class="styles.track">
                  <span
                    v-for="h in line.headings"
                    :key="h.sprints[0]!.number"
                    :class="styles.sprint"
                    :style="place(h.left, h.width)"
                    :title="h.sprints.map((s) => t('boardRoadmap.sprint', dates(s))).join('\n')"
                    data-test="sprint"
                  >
                    <span aria-hidden="true">{{
                      h.sprints.map((s) => `${s.title} · ${short(s.startsOn)}`).join(', ')
                    }}</span>
                    <span v-for="s in h.sprints" :key="s.number" :class="styles.hidden">
                      {{ t('boardRoadmap.sprint', dates(s)) }}
                    </span>
                  </span>
                  <span v-if="!line.columns.length" :class="styles.none">
                    {{ t('boardRoadmap.noSprints') }}
                  </span>
                  <span
                    v-if="line.today !== null"
                    :class="styles.today"
                    :style="place(line.today)"
                    data-test="today"
                  >
                    <span :class="styles.flag" aria-hidden="true">{{
                      t('boardRoadmap.today')
                    }}</span>
                    <span :class="styles.hidden">{{
                      t('boardRoadmap.todayDate', { date: formatDate(now, 'UTC') })
                    }}</span>
                  </span>
                </div>
              </td>
            </tr>
          </thead>
          <tbody v-for="g in lanes" :key="g.id">
            <tr v-if="g.name !== null">
              <th scope="rowgroup" colspan="2" :class="styles.group">
                <span :class="styles.groupName">
                  {{ g.name }}
                  <span :class="styles.count">{{ t('boardTable.groupCount', g.rows.length) }}</span>
                </span>
              </th>
            </tr>
            <tr v-for="{ row, bar } in g.rows" :key="row.id" :data-row="row.id">
              <th scope="row" :class="styles.item">
                <PynBoardTableTitle
                  :row="{ ...row, canEdit: false }"
                  @open="emit('open', row.id)"
                />
              </th>
              <td>
                <div :class="styles.track">
                  <span
                    v-if="bar"
                    :class="[styles.bar, row.state === 'closed' && styles.done]"
                    :style="place(bar.left, bar.width)"
                    :title="t('boardRoadmap.sprint', dates(bar))"
                    data-test="bar"
                  >
                    <span :class="styles.label" aria-hidden="true">{{ bar.title }}</span>
                    <span :class="styles.hidden">{{ t('boardRoadmap.bar', dates(bar)) }}</span>
                  </span>
                  <span v-else :class="styles.hidden">{{ t('boardRoadmap.unscheduled') }}</span>
                  <span
                    v-if="line.today !== null"
                    :class="styles.today"
                    :style="place(line.today)"
                    aria-hidden="true"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!rows.length" :class="styles.empty">{{ t('boardRoadmap.empty') }}</p>
      <PynLoadMore v-if="hasMore" :busy="loadingMore" @more="emit('loadMore')" />
    </template>
  </div>
</template>
