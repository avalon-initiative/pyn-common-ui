<script setup lang="ts" generic="T">
import styles from '../styles/PynDataTable.module.scss'
import type { DataColumn } from '../types/table.types'

defineProps<{
  columns: DataColumn[]
  rows: T[]
  rowKey: (row: T) => string
  /** Accessible name of the table. */
  label: string
  rowClass?: string
  /** Extra attributes of a row, such as its state. */
  rowAttrs?: (row: T) => Record<string, string | undefined>
  /** Rows with a full-width line under them, filled by the `detail` slot. */
  hasDetail?: (row: T) => boolean
}>()

const classes = (c: DataColumn) => [
  c.shrink && styles.shrink,
  c.align === 'end' && styles.end,
  c.primary && styles.primary,
]
</script>

<template>
  <div :class="styles.box">
    <!-- eslint-disable vuejs-accessibility/no-redundant-roles -- stacked rows change display, which drops the implicit roles -->
    <table role="table" :class="styles.table" :aria-label="label">
      <thead role="rowgroup">
        <tr role="row">
          <th
            v-for="c in columns"
            :key="c.key"
            role="columnheader"
            scope="col"
            :class="[classes(c), c.keepHead && styles.keep]"
            :data-label="c.label"
          >
            <slot :name="`head-${c.key}`">
              <span :class="c.hideLabel ? styles.hidden : undefined">{{ c.label }}</span>
            </slot>
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <template v-for="row in rows" :key="rowKey(row)">
          <tr role="row" :class="[styles.row, rowClass]" v-bind="rowAttrs?.(row)">
            <td
              v-for="c in columns"
              :key="c.key"
              role="cell"
              :class="classes(c)"
              :data-label="c.hideLabel || c.primary ? undefined : c.label"
            >
              <div><slot :name="`cell-${c.key}`" :row="row" /></div>
            </td>
          </tr>
          <tr v-if="hasDetail?.(row)" role="row" :class="styles.detail">
            <td role="cell" :colspan="columns.length"><slot name="detail" :row="row" /></td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>
