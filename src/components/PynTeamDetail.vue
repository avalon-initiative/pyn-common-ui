<script setup lang="ts">
import { computed, ref } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynFilterList from './PynFilterList.vue'
import PynIcon from './PynIcon.vue'
import PynSettingsSection from './PynSettingsSection.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynTeamDetail.module.scss'
import { useT } from '../state/i18n.state'
import { formatDate } from '../utils/datetime'
import { repoPath } from '../state/repo.state'
import { matchingMembers, splitRepo, teamRows, toggleMember } from '../state/team.state'
import type { TeamInfo, TeamMemberRole } from '../types/team.types'

const props = defineProps<{
  team: TeamInfo
  /** Organization members who could be added. */
  candidates: string[]
  /** Whether the viewer may add and remove members and set their roles. */
  owner: boolean
  busy?: boolean
  error?: string
}>()
const emit = defineEmits<{
  add: [user: string]
  remove: [user: string]
  removeMany: [users: string[]]
  setRole: [user: string, role: TeamMemberRole]
}>()
const { t } = useT()

const query = ref('')
const adding = defineModel<boolean>('adding', { default: false })
const picked = ref('')
const chosen = ref<string[]>([])

const rows = computed(() => teamRows(props.team))
const shown = computed(() =>
  matchingMembers(
    rows.value.map((r) => r.user),
    query.value,
  ),
)
const roles = computed(() => new Map(rows.value.map((r) => [r.user, r.role])))
const hasRoles = computed(() => props.team.member_roles !== undefined)
const allChosen = computed(
  () => shown.value.length > 0 && shown.value.every((u) => chosen.value.includes(u)),
)

function add() {
  if (!picked.value) return
  emit('add', picked.value)
  picked.value = ''
}
function selectAll(e: Event) {
  const on = (e.target as HTMLInputElement).checked
  chosen.value = on
    ? [...new Set([...chosen.value, ...shown.value])]
    : chosen.value.filter((u) => !shown.value.includes(u))
}
function removeChosen() {
  const users = chosen.value.filter((u) => props.team.members.includes(u))
  chosen.value = []
  emit('removeMany', users)
}
</script>

<template>
  <section :class="styles.page">
    <aside :class="styles.about" data-about :aria-label="t('teamDetail.aboutLabel')">
      <PynAvatar :username="team.slug" :name="team.name" size="xl" :class="styles.avatar" />
      <h2 :class="styles.title">{{ team.name }}</h2>
      <p :class="styles.meta">
        <code>{{ team.slug }}</code> ·
        {{ t('teamDetail.created', { date: formatDate(team.created_at) }) }}
      </p>
      <h3 :class="styles.aboutHeading">{{ t('teamDetail.about') }}</h3>
      <p :class="team.description ? styles.description : styles.muted" data-description>
        {{ team.description || t('teamDetail.noDescription') }}
      </p>
    </aside>

    <div :class="styles.main">
      <PynSettingsSection
        :title="t('teamDetail.members')"
        :description="hasRoles ? t('teamDetail.leadsHelp') : undefined"
        plain
      >
        <div v-if="owner && adding" :class="styles.panel" data-add>
          <p v-if="!candidates.length" :class="styles.muted">
            {{ t('teamDetail.allAdded') }}
          </p>
          <form v-else :class="styles.form" @submit.prevent="add">
            <label :class="styles.field"
              >{{ t('teamDetail.addLabel') }}
              <select v-model="picked" :class="styles.input" required>
                <option value="" disabled>{{ t('teamDetail.choose') }}</option>
                <option v-for="c in candidates" :key="c" :value="c">{{ c }}</option>
              </select>
            </label>
            <button type="submit" :class="styles.primary" :disabled="busy">
              {{ t('teamDetail.add') }}
            </button>
            <button type="button" :class="styles.cancel" @click="adding = false">
              {{ t('teamDetail.cancel') }}
            </button>
          </form>
          <p v-if="candidates.length && team.repos.length" :class="styles.muted" data-grants>
            {{ t('teamDetail.grantsAccess') }}
          </p>
        </div>
        <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
        <PynFilterList
          v-model:query="query"
          :noun="t('teamDetail.noun')"
          :plural="t('teamDetail.nounPlural')"
          :search-label="t('teamDetail.find')"
          :placeholder="t('teamDetail.findPlaceholder')"
          :label="t('teamDetail.listLabel')"
          :count="shown.length"
          :filtered="query.trim() !== ''"
          :empty-title="t('teamDetail.empty')"
          :empty-description="owner ? t('teamDetail.emptyManage') : t('teamDetail.emptyView')"
          :page-size="Math.max(shown.length, 1)"
        >
          <template v-if="owner" #actions>
            <button
              type="button"
              :class="styles.primary"
              :aria-expanded="adding"
              @click="adding = !adding"
            >
              {{ t('teamDetail.addMember') }}
            </button>
          </template>
          <template v-if="owner && shown.length" #lead>
            <input
              type="checkbox"
              :class="styles.check"
              :checked="allChosen"
              :aria-label="t('teamDetail.selectAll')"
              data-select-all
              @change="selectAll"
            />
          </template>
          <template v-if="owner && chosen.length" #header>
            <button
              type="button"
              :class="styles.danger"
              :disabled="busy"
              data-remove-selected
              @click="removeChosen"
            >
              {{ t('teamDetail.removeSelected', { count: chosen.length }) }}
            </button>
          </template>
          <li v-for="u in shown" :key="u" :class="styles.item" data-member>
            <span :class="styles.who">
              <input
                v-if="owner"
                type="checkbox"
                :class="styles.check"
                :checked="chosen.includes(u)"
                :aria-label="t('teamDetail.select', { user: u })"
                @change="chosen = toggleMember(chosen, u)"
              />
              <PynAvatar :username="u" size="sm" />
              <strong><PynPerson :name="u" account /></strong>
            </span>
            <span v-if="hasRoles || owner" :class="styles.aside">
              <span
                v-if="roles.get(u)"
                :class="[styles.role, roles.get(u) === 'lead' && styles.lead]"
                data-member-role
                >{{ roles.get(u) === 'lead' ? t('teamDetail.lead') : t('teamDetail.member') }}</span
              >
              <button
                v-if="owner && roles.get(u)"
                type="button"
                :class="styles.roleButton"
                :disabled="busy"
                :aria-label="
                  roles.get(u) === 'lead'
                    ? t('teamDetail.makeMemberUser', { user: u })
                    : t('teamDetail.makeLeadUser', { user: u })
                "
                data-set-role
                @click="emit('setRole', u, roles.get(u) === 'lead' ? 'member' : 'lead')"
              >
                {{
                  roles.get(u) === 'lead' ? t('teamDetail.makeMember') : t('teamDetail.makeLead')
                }}
              </button>
              <button
                v-if="owner"
                type="button"
                :class="styles.danger"
                :disabled="busy"
                :aria-label="t('teamDetail.removeUser', { user: u })"
                data-remove
                @click="emit('remove', u)"
              >
                {{ t('teamDetail.remove') }}
              </button>
            </span>
          </li>
        </PynFilterList>
      </PynSettingsSection>

      <PynSettingsSection :title="t('teamDetail.repositories')" plain>
        <ul v-if="team.repos.length" :class="styles.list" data-repos>
          <li v-for="r in team.repos" :key="r.repo" :class="styles.item">
            <a :href="repoPath(splitRepo(r.repo))" :class="styles.link">
              <PynIcon name="repo" />{{ splitRepo(r.repo).name }}
            </a>
            <span :class="styles.pill" data-role>{{ r.role }}</span>
          </li>
        </ul>
        <p v-else :class="styles.muted">{{ t('teamDetail.noRepositories') }}</p>
      </PynSettingsSection>
    </div>
  </section>
</template>
