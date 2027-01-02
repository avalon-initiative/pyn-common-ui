<script setup lang="ts">
import { computed } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynLoading from './PynLoading.vue'
import styles from '../styles/PynDirectoryTeam.module.scss'
import { useT } from '../state/i18n.state'
import type { DirectoryTeam } from '../types/directory.types'

const props = defineProps<{
  team?: DirectoryTeam | null
  loading?: boolean
  error?: string
}>()
const emit = defineEmits<{ person: [user: string] }>()
const { t } = useT()

const members = computed(() =>
  [...(props.team?.members ?? [])].sort((a, b) => Number(b.lead) - Number(a.lead)),
)
</script>

<template>
  <div :class="styles.team">
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <PynLoading v-if="loading" variant="block" :label="t('directoryTeam.loading')" />
    <template v-else-if="team">
      <h2 :class="styles.name">
        <bdi>{{ team.name }}</bdi>
      </h2>
      <p :class="styles.description">{{ team.description || t('directoryTeam.noDescription') }}</p>
      <h3 :class="styles.heading">{{ t('directoryTeam.members') }}</h3>
      <ul v-if="members.length" :class="styles.list" :aria-label="t('directoryTeam.list')">
        <li v-for="m in members" :key="m.identity.user" :class="styles.item" data-member>
          <button type="button" :class="styles.person" @click="emit('person', m.identity.user)">
            <PynAvatar
              :username="m.identity.user"
              :name="m.identity.display_name"
              :src="m.identity.avatar_url"
            />
            <bdi v-if="m.identity.display_name" :class="styles.display">{{
              m.identity.display_name
            }}</bdi>
            <span :class="styles.username">{{ m.identity.user }}</span>
            <span v-if="m.lead" :class="styles.badge">{{ t('directoryTeam.lead') }}</span>
          </button>
        </li>
      </ul>
      <p v-else :class="styles.empty" data-empty>{{ t('directoryTeam.empty') }}</p>
    </template>
  </div>
</template>
