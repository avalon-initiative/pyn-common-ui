<script setup lang="ts">
import I18nT from './PynI18nT.vue'
import PynIcon from './PynIcon.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynPullRequestRow.module.scss'
import { useT } from '../state/i18n.state'
import { isDraft, pullWhen, reviewLabel } from '../state/pull-request.state'
import { formatAgo } from '../utils/ago'
import type { WorkRepo } from '../types/dashboard.types'
import type { PullRequestSummary } from '../types/pull-request.types'

defineProps<{
  pull: PullRequestSummary
  /** The repository, for a list across repositories. */
  repo?: WorkRepo
  now?: Date
}>()

const ICON = { open: 'pull-request', merged: 'merge', closed: 'pull-closed' } as const
const { t } = useT()
const comments = (n: number) => t('pullRequestList.comments', n)
const lockedText = (n: number) => t('pullRequestList.locked', n)
</script>

<template>
  <li
    :class="styles.row"
    :data-state="pull.state"
    :data-draft="isDraft(pull) || undefined"
    data-pull
  >
    <PynIcon
      :name="isDraft(pull) ? 'pull-draft' : ICON[pull.state]"
      :class="[styles.icon, styles[isDraft(pull) ? 'draft' : pull.state]]"
    />
    <div :class="styles.main">
      <a v-if="pull.href" :href="pull.href" :class="styles.title">{{ pull.title }}</a>
      <span v-else :class="styles.title">{{ pull.title }}</span>
      <span v-if="isDraft(pull)" :class="styles.draftLabel" data-draft-label>{{
        t('pullRequestList.draft')
      }}</span>
      <span v-if="pull.locked" :class="styles.locked" data-locked>
        <PynIcon name="lock" />{{ lockedText(pull.locked) }}
      </span>
      <p :class="styles.meta">
        <a v-if="repo" :href="repo.href" :class="styles.repo">{{ repo.label }}</a>
        {{ ' ' }}
        <I18nT keypath="pullRequestList.meta">
          <template #number>!{{ pull.number }}</template>
          <template #verb>{{ pullWhen(pull, t).verb }}</template>
          <template #ago>{{ formatAgo(pullWhen(pull).at, now ?? new Date()) }}</template>
          <template #author>
            <PynPerson :name="pull.author.user" :identity="pull.author" :avatar="false" />
          </template>
          <template #head
            ><code>{{ pull.head }}</code></template
          >
          <template #base
            ><code>{{ pull.base }}</code></template
          >
        </I18nT>
      </p>
    </div>
    <span
      v-if="reviewLabel(pull.review, t)"
      :class="[styles.review, styles[pull.review]]"
      data-review
      >{{ reviewLabel(pull.review, t) }}</span
    >
    <span v-if="pull.comments" :class="styles.comments" :title="comments(pull.comments)">
      <PynIcon name="comment" />{{ pull.comments }}
      <span :class="styles.hidden">{{ comments(pull.comments) }}</span>
    </span>
  </li>
</template>
