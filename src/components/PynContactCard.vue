<script setup lang="ts">
import { computed } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynDialog from './PynDialog.vue'
import PynLoading from './PynLoading.vue'
import styles from '../styles/PynContactCard.module.scss'
import { chatHref, mailtoHref, telHref } from '../state/contact.state'
import { useT } from '../state/i18n.state'
import type { DirectoryCard } from '../types/directory.types'

const props = defineProps<{
  open: boolean
  card?: DirectoryCard | null
  /** The address of a team's directory page. */
  teamHref: (slug: string) => string
  loading?: boolean
  error?: string
}>()
const emit = defineEmits<{ close: [] }>()
const { t } = useT()

// The card may still be the last person's while the next one loads or fails.
const shown = computed(() => (props.loading || props.error ? null : props.card))
const title = computed(
  () => shown.value?.identity.display_name || shown.value?.identity.user || t('contactCard.title'),
)
const rows = computed(() => {
  const c = props.card?.contact ?? {}
  return [
    { key: 'email', label: t('contactCard.email'), value: c.email, link: mailtoHref },
    { key: 'phone', label: t('contactCard.phone'), value: c.phone, link: telHref },
    { key: 'chat', label: t('contactCard.chat'), value: c.chat, link: chatHref },
  ].flatMap(({ key, label, value, link }) =>
    value ? [{ key, label, value, href: link(value) }] : [],
  )
})
</script>

<template>
  <PynDialog :open="open" :title="title" @close="emit('close')">
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <PynLoading v-if="loading" variant="block" :label="t('contactCard.loading')" />
    <div v-else-if="card && shown" :class="styles.card">
      <div :class="styles.who">
        <PynAvatar
          :username="card.identity.user"
          :name="card.identity.display_name"
          :src="card.identity.avatar_url"
          size="xl"
        />
        <span :class="styles.username">{{ card.identity.user }}</span>
      </div>

      <h3 :class="styles.heading">{{ t('contactCard.contact') }}</h3>
      <dl v-if="rows.length" :class="styles.contact">
        <div v-for="row in rows" :key="row.key" :class="styles.row" :data-contact="row.key">
          <dt :class="styles.term">{{ row.label }}</dt>
          <dd :class="styles.value">
            <a
              v-if="row.href"
              :href="row.href"
              :class="styles.link"
              :target="row.key === 'chat' ? '_blank' : undefined"
              rel="nofollow noopener noreferrer"
              ><bdi>{{ row.value }}</bdi></a
            >
            <bdi v-else>{{ row.value }}</bdi>
          </dd>
        </div>
      </dl>
      <p v-else :class="styles.empty" data-empty>{{ t('contactCard.empty') }}</p>

      <h3 :class="styles.heading">{{ t('contactCard.teams') }}</h3>
      <ul v-if="card.teams.length" :class="styles.teams">
        <li v-for="team in card.teams" :key="team.slug" :class="styles.team" data-team>
          <a :href="teamHref(team.slug)" :class="styles.link">
            <bdi>{{ team.name }}</bdi>
          </a>
          <span v-if="team.lead" :class="styles.badge">{{ t('contactCard.lead') }}</span>
        </li>
      </ul>
      <p v-else :class="styles.empty">{{ t('contactCard.noTeams') }}</p>
    </div>
  </PynDialog>
</template>
