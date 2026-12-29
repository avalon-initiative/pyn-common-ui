<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { reactive } from 'vue'
import PynLoadMore from './PynLoadMore.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynAudit.module.scss'
import { formatDateTime } from '../utils/datetime'
import { commitSubject } from '../utils/commit-message'
import { pullNumbered } from '../state/refs.state'
import { AUDIT_ACTIONS, auditActionLabel, auditTimeLabel, splitAuditIds } from '../state/repo.state'
import type { AuditEntry, AuditFilter } from '../types/repo.types'

const props = defineProps<{
  entries: AuditEntry[]
  filter?: AuditFilter
  /** Hides the filter form for logs the server cannot filter. */
  plain?: boolean
  hasMore?: boolean
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{ filter: [AuditFilter]; more: [] }>()

const form = reactive<AuditFilter>({
  path: '',
  actor: '',
  action: '',
  ...props.filter,
})
</script>

<template>
  <section :class="styles.page">
    <form v-if="!plain" :class="styles.filters" @submit.prevent="emit('filter', { ...form })">
      <input v-model="form.actor" :class="styles.input" placeholder="Actor" aria-label="Actor" />
      <input v-model="form.path" :class="styles.input" placeholder="Path" aria-label="Path" />
      <select v-model="form.action" :class="styles.input" aria-label="Action">
        <option value="">Any action</option>
        <option v-for="a in AUDIT_ACTIONS" :key="a" :value="a" :title="a">
          {{ auditActionLabel(a) }}
        </option>
      </select>
      <button type="submit" :class="styles.button" :disabled="busy">Filter</button>
    </form>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <ul v-if="entries.length" :class="styles.list">
      <li v-for="e in entries" :key="e.id" :class="styles.item">
        <div :class="styles.main">
          <div :class="styles.headline">
            <span :class="styles.action" :title="e.action" :data-action="e.action">
              {{ auditActionLabel(e.action) }}
            </span>
            <code v-if="e.path" :class="styles.path">{{ e.path }}</code>
          </div>
          <div :class="styles.meta">
            <template
              v-for="(part, i) in splitAuditIds(pullNumbered(e.action, commitSubject(e.detail)))"
              :key="i"
            >
              <code v-if="part.id" :class="styles.id" :title="part.id">{{ part.text }}</code>
              <template v-else>{{ part.text }}</template>
            </template>
          </div>
          <dl v-if="e.times && Object.keys(e.times).length" :class="styles.times">
            <div v-for="(value, key) in e.times" :key="key" :class="styles.time">
              <dt>{{ auditTimeLabel(String(key)) }}</dt>
              <dd>
                <time :datetime="value">{{ formatDateTime(value) }}</time>
              </dd>
            </div>
          </dl>
        </div>
        <div :class="[styles.meta, styles.aside]">
          <PynPerson :name="e.actor" :current="e.actor_current" :identity="e.actor_public" /> ·
          {{ formatDateTime(e.at) }}
        </div>
      </li>
    </ul>
    <p v-else :class="styles.empty">No matching events.</p>
    <PynLoadMore v-if="hasMore" :busy="busy" label="Load older events" @more="emit('more')" />
  </section>
</template>
