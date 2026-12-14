<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, ref, useId } from 'vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynRepoLinksInput.module.scss'
import { MAX_LINK_NAME, MAX_REPO_LINKS, checkLinks } from '../state/repo-links.state'
import type { RepoLink } from '../types/repo.types'

defineProps<{ disabled?: boolean }>()
const links = defineModel<RepoLink[]>({ default: () => [] })

const id = useId()
const checked = ref(false)
const rows = computed(() =>
  Array.from({ length: MAX_REPO_LINKS }, (_, i) => links.value[i] ?? { name: '', url: '' }),
)
const result = computed(() => checkLinks(rows.value))
const errors = computed(() => (checked.value ? result.value.errors : []))

const fields = [
  {
    key: 'name',
    label: 'Name',
    type: 'text',
    max: MAX_LINK_NAME,
    placeholder: 'Docs',
    autocomplete: 'off',
  },
  {
    key: 'url',
    label: 'URL',
    type: 'url',
    placeholder: 'https://example.com',
    autocomplete: 'url',
    max: undefined,
  },
] as const

function set(i: number, field: keyof RepoLink, value: string) {
  links.value = rows.value.map((r, at) => (at === i ? { ...r, [field]: value } : r))
}

/** Shows the errors and focuses the first bad field; returns the cleaned links, or null. */
function check(): RepoLink[] | null {
  checked.value = true
  const r = result.value
  if (r.ok) return r.links
  const i = r.errors.findIndex((e) => e.name || e.url)
  const field = r.errors[i]?.name ? 'name' : 'url'
  document.getElementById(`${id}-${i}-${field}`)?.focus()
  return null
}

defineExpose({ check })
</script>

<template>
  <fieldset :class="styles.links">
    <legend :class="styles.legend">Links</legend>
    <p :class="styles.help">Up to {{ MAX_REPO_LINKS }}, each shown as "Name: link".</p>
    <fieldset v-for="(row, i) in rows" :key="i" :class="styles.row" data-link-row>
      <legend :class="styles.hidden">Link {{ i + 1 }}</legend>
      <PynTextField
        v-for="f in fields"
        :id="`${id}-${i}-${f.key}`"
        :key="f.key"
        :model-value="row[f.key]"
        :type="f.type"
        :label="f.label"
        :maxlength="f.max"
        :counter="false"
        :placeholder="f.placeholder"
        :autocomplete="f.autocomplete"
        :disabled="disabled"
        :error="errors[i]?.[f.key]"
        :class="styles.cell"
        :data-link-field="f.key"
        @update:model-value="set(i, f.key, $event)"
      />
    </fieldset>
  </fieldset>
</template>
