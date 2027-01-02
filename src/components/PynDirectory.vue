<script setup lang="ts">
import { computed } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynLoading from './PynLoading.vue'
import PynLoadMore from './PynLoadMore.vue'
import PynPeopleSearch from './PynPeopleSearch.vue'
import PynSegmentedControl from './PynSegmentedControl.vue'
import styles from '../styles/PynDirectory.module.scss'
import { useT } from '../state/i18n.state'
import type { DirectoryTab, DirectoryTeamEntry } from '../types/directory.types'
import type { PublicIdentity } from '../types/profile.types'

defineProps<{
  people: PublicIdentity[]
  teams: DirectoryTeamEntry[]
  /** The address of a team's directory page. */
  teamHref: (slug: string) => string
  /** The shown list is loading its first page or a search. */
  loading?: boolean
  /** The next page is loading. */
  busy?: boolean
  /** The shown list has a next page. */
  hasMore?: boolean
  error?: string
}>()
const tab = defineModel<DirectoryTab>('tab', { default: 'people' })
const emit = defineEmits<{
  search: [q: string, tab: DirectoryTab]
  more: [tab: DirectoryTab]
  person: [user: string]
}>()
const { t } = useT()

const options = computed(() => [
  { value: 'people', label: t('directory.people') },
  { value: 'teams', label: t('directory.teams') },
])
</script>

<template>
  <div :class="styles.directory">
    <PynSegmentedControl v-model="tab" :legend="t('directory.section')" :options="options" />
    <!-- Both stay mounted so each list keeps its own query. -->
    <PynPeopleSearch
      v-show="tab === 'people'"
      :label="t('directory.searchPeople')"
      :placeholder="t('directory.searchPeoplePlaceholder')"
      :busy="loading"
      data-search="people"
      @search="emit('search', $event, 'people')"
    />
    <PynPeopleSearch
      v-show="tab === 'teams'"
      :label="t('directory.searchTeams')"
      :placeholder="t('directory.searchTeamsPlaceholder')"
      :busy="loading"
      data-search="teams"
      @search="emit('search', $event, 'teams')"
    />
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <PynLoading v-if="loading" variant="block" :label="t('directory.loading')" />
    <template v-else>
      <template v-if="tab === 'people'">
        <ul v-if="people.length" :class="styles.list">
          <li v-for="p in people" :key="p.user" :class="styles.item" data-person>
            <button type="button" :class="styles.person" @click="emit('person', p.user)">
              <PynAvatar :username="p.user" :name="p.display_name" :src="p.avatar_url" />
              <bdi v-if="p.display_name" :class="styles.display">{{ p.display_name }}</bdi>
              <span :class="styles.username">{{ p.user }}</span>
            </button>
          </li>
        </ul>
        <p v-else-if="!error" :class="styles.empty" data-empty>{{ t('directory.emptyPeople') }}</p>
      </template>
      <template v-else>
        <ul v-if="teams.length" :class="styles.list">
          <li v-for="team in teams" :key="team.slug" :class="styles.team" data-team>
            <div :class="styles.head">
              <a :href="teamHref(team.slug)" :class="styles.link">
                <bdi>{{ team.name }}</bdi>
              </a>
              <span :class="styles.meta">{{ t('directory.members', team.member_count) }}</span>
            </div>
            <p v-if="team.description" :class="styles.description">{{ team.description }}</p>
            <div v-if="team.leads.length" :class="styles.leads">
              <span :class="styles.meta">{{ t('directory.leads') }}</span>
              <button
                v-for="lead in team.leads"
                :key="lead.user"
                type="button"
                :class="styles.lead"
                data-lead
                @click="emit('person', lead.user)"
              >
                <bdi>{{ lead.display_name || lead.user }}</bdi>
              </button>
            </div>
          </li>
        </ul>
        <p v-else-if="!error" :class="styles.empty" data-empty>{{ t('directory.emptyTeams') }}</p>
      </template>
      <PynLoadMore
        v-if="hasMore"
        :label="t('directory.loadMore')"
        :busy="busy"
        @more="emit('more', tab)"
      />
    </template>
  </div>
</template>
