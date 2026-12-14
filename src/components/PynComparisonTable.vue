<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { useId } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynComparisonTable.module.scss'
import type { ComparisonColumn, ComparisonGroup, ComparisonValue } from '../types/public-page.types'

withDefaults(
  defineProps<{
    /** Table caption; it also names the scroll region. */
    caption: string
    showCaption?: boolean
    columns: ComparisonColumn[]
    groups: ComparisonGroup[]
    /** Note under the table, tied to it as its description. */
    note?: string
    includedLabel?: string
    notIncludedLabel?: string
  }>(),
  { includedLabel: 'Included', notIncludedLabel: 'Not included' },
)
const id = useId()

const kind = (value: ComparisonValue | undefined) =>
  value === true ? 'yes' : value === false ? 'no' : 'text'
</script>

<template>
  <div :class="styles.wrapper">
    <!-- Focusable so keyboard users can scroll it when it overflows on narrow screens. -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-noninteractive-tabindex -->
    <div
      :class="styles.scroller"
      role="region"
      :aria-labelledby="`${id}-caption`"
      tabindex="0"
      data-compare-scroller
    >
      <table
        :class="styles.table"
        :style="{ '--pyn-compare-columns': columns.length }"
        :aria-describedby="note ? `${id}-note` : undefined"
      >
        <caption :id="`${id}-caption`" :class="showCaption ? styles.caption : styles.hidden">
          {{
            caption
          }}
        </caption>
        <thead>
          <tr>
            <td :class="styles.corner" />
            <th
              v-for="column in columns"
              :key="column.id"
              scope="col"
              :class="[styles.columnHead, column.featured && styles.featured]"
              :data-featured="column.featured || undefined"
            >
              {{ column.label }}
              <span v-if="column.detail" :class="styles.detail">{{ column.detail }}</span>
            </th>
          </tr>
        </thead>
        <tbody v-for="group in groups" :key="group.label">
          <tr :class="styles.groupRow">
            <th scope="rowgroup" :colspan="columns.length + 1" :class="styles.groupHead">
              {{ group.label }}
            </th>
          </tr>
          <tr v-for="row in group.rows" :key="row.label">
            <th scope="row" :class="styles.rowHead">{{ row.label }}</th>
            <td
              v-for="column in columns"
              :key="column.id"
              :class="[
                styles.cell,
                column.featured && styles.featured,
                kind(row.values[column.id]) === 'no' && styles.no,
              ]"
              :data-value="kind(row.values[column.id])"
            >
              <template v-if="row.values[column.id] === true">
                <PynIcon name="check" :class="styles.yes" />
                <span :class="styles.hidden">{{ includedLabel }}</span>
              </template>
              <template v-else-if="row.values[column.id] === false">
                <span aria-hidden="true">—</span>
                <span :class="styles.hidden">{{ notIncludedLabel }}</span>
              </template>
              <template v-else>{{ row.values[column.id] }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="note" :id="`${id}-note`" :class="styles.note">{{ note }}</p>
  </div>
</template>
