<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, reactive, useId, watch } from 'vue'
import styles from '../styles/PynRoles.module.scss'
import {
  ADMIN_KEEPS,
  PERMISSION_INFO,
  changedGrants,
  isKeptPermission,
  permissionRows,
} from '../state/roles.state'
import { pluralize } from '../utils/plural'
import type { RoleGrant } from '../types/repo.types'

const props = defineProps<{
  grants: RoleGrant[]
  canEdit?: boolean
  busy?: boolean
  error?: string
}>()
/** Emits the roles that changed, each with its full permission list. */
const emit = defineEmits<{ save: [grants: RoleGrant[]] }>()

const id = useId()
const draft = reactive<Record<string, string[]>>({})
function reset() {
  for (const k of Object.keys(draft)) delete draft[k]
  for (const g of props.grants) draft[g.role] = [...g.permissions]
}
reset()
watch(() => props.grants, reset, { deep: true })

const rows = computed(() => permissionRows(props.grants))
const changed = computed(() => changedGrants(props.grants, draft))
const has = (role: string, p: string) => !!draft[role]?.includes(p)
const isChanged = (g: RoleGrant, p: string) => has(g.role, p) !== g.permissions.includes(p)
const changes = computed(() =>
  props.grants.reduce((n, g) => n + rows.value.filter((p) => isChanged(g, p)).length, 0),
)
const label = (p: string) => PERMISSION_INFO[p]?.name ?? p
const roleName = (r: string) => r.charAt(0).toUpperCase() + r.slice(1)
const hasAdmin = computed(() => props.grants.some((g) => g.role === 'admin'))

function toggle(role: string, p: string, on: boolean) {
  const list = draft[role] ?? []
  draft[role] = on ? [...list, p] : list.filter((x) => x !== p)
}
</script>

<template>
  <section :class="styles.page" :aria-labelledby="`${id}-title`">
    <h2 :id="`${id}-title`" :class="styles.heading">Roles</h2>
    <p :class="styles.intro">
      Each person and team in this repository has a role. Choose what each role allows; a change
      applies to everyone with that role.
    </p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <form :class="styles.form" @submit.prevent="emit('save', changed)">
      <div :class="styles.box">
        <table :class="styles.table">
          <caption :class="styles.hidden">
            Permissions of each role
          </caption>
          <thead>
            <tr>
              <th scope="col">Permission</th>
              <th v-for="g in grants" :key="g.role" scope="col" :class="styles.roleCol">
                {{ roleName(g.role) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in rows" :key="p">
              <th scope="row" :class="styles.permCell">
                <span :class="styles.name">{{ label(p) }}</span>
                <span v-if="PERMISSION_INFO[p]" :class="styles.description">{{
                  PERMISSION_INFO[p].description
                }}</span>
              </th>
              <td
                v-for="g in grants"
                :key="g.role"
                :class="styles.cell"
                :data-changed="isChanged(g, p) || undefined"
              >
                <input
                  type="checkbox"
                  :class="styles.check"
                  :aria-label="`${label(p)} for ${roleName(g.role)}`"
                  :checked="has(g.role, p) || isKeptPermission(g.role, p)"
                  :disabled="!canEdit || isKeptPermission(g.role, p)"
                  :aria-describedby="isKeptPermission(g.role, p) ? `${id}-kept` : undefined"
                  @change="toggle(g.role, p, ($event.target as HTMLInputElement).checked)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="hasAdmin" :id="`${id}-kept`" :class="styles.note">
        Admins always keep {{ ADMIN_KEEPS.map(label).join(' and ') }}, so someone can always manage
        the repository.
      </p>
      <div v-if="canEdit" :class="styles.actions">
        <button type="submit" :class="styles.save" :disabled="busy || !changes">
          Save changes
        </button>
        <button v-if="changes" type="button" :class="styles.button" :disabled="busy" @click="reset">
          Discard
        </button>
        <span :class="styles.unsaved" aria-live="polite" data-unsaved>{{
          changes ? pluralize(changes, 'unsaved change') : ''
        }}</span>
      </div>
    </form>
  </section>
</template>
