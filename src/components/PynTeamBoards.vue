<script setup lang="ts">
import { useId } from 'vue'
import PynEmptyState from './PynEmptyState.vue'
import PynLoading from './PynLoading.vue'
import styles from '../styles/PynTeamBoards.module.scss'
import { useT } from '../state/i18n.state'
import type { TeamBoard } from '../types/board.types'

defineProps<{
  boards: TeamBoard[]
  loading?: boolean
  /** Why the list could not be loaded. */
  error?: string
}>()
const { t } = useT()
const headingId = useId()
</script>

<template>
  <section :class="styles.section" :aria-labelledby="headingId">
    <h2 :id="headingId" :class="styles.heading">{{ t('teamBoards.heading') }}</h2>
    <PynLoading v-if="loading" variant="block" />
    <p v-else-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div v-else-if="!boards.length" :class="styles.box">
      <PynEmptyState
        compact
        :heading-level="3"
        kind="empty"
        :title="t('teamBoards.empty')"
        description=""
      />
    </div>
    <ul v-else :class="[styles.box, styles.rows]">
      <li v-for="b in boards" :key="b.number" :class="styles.row" data-board>
        <h3 :class="styles.title">
          <a v-if="b.href" :href="b.href">{{ b.title }}</a>
          <template v-else>{{ b.title }}</template>
        </h3>
        <span v-if="b.runningSprint" :class="styles.sprint">{{
          t('teamBoards.running', { title: b.runningSprint.title })
        }}</span>
      </li>
    </ul>
  </section>
</template>
