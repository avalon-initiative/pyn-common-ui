<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynBranchPicker from './PynBranchPicker.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynBranchBar.module.scss'
import { formatDateTime } from '../utils/datetime'
import { formatAgo } from '../utils/ago'
import { shortCommit } from '../state/tags.state'
import type { BranchOption } from '../types/branch.types'
import type { RefKind, TagOption } from '../types/tag.types'

defineProps<{
  branch: string
  /** Branches for the selector; without them the branch shows as a static label. */
  branches?: BranchOption[]
  branchesLoading?: boolean
  branchesError?: string
  /** Where "View all branches" in the selector panel and the branches link go. */
  branchesHref?: string
  /** Shown in the branches link; the number's space is held while it is unknown. */
  branchCount?: number
  /** Shows the tags entry: a link with `tagCount` when `tagsHref` is given, otherwise a not-supported placeholder. */
  showTags?: boolean
  tagCount?: number
  /** Where the tags link and "View all tags" in the selector panel go. */
  tagsHref?: string
  /** Tags for the picker's Tags tab; omitted keeps the not-supported state there. */
  tags?: TagOption[]
  tagsLoading?: boolean
  tagsError?: string
  /** Whether the ref in view is a branch, a tag or a commit id; omitted is a branch. */
  currentKind?: RefKind
  /** Shows the Go to file button, which emits `goToFile`. */
  goToFile?: boolean
  files?: number
  updatedAt?: string | null
  now?: Date
}>()
defineEmits<{ select: [name: string, kind: RefKind]; goToFile: [] }>()
</script>

<template>
  <div :class="styles.bar">
    <PynBranchPicker
      v-if="branches"
      :class="styles.picker"
      :branches="branches"
      :current="branch"
      :loading="branchesLoading"
      :error="branchesError"
      :all-href="branchesHref"
      :tags="tags"
      :tags-loading="tagsLoading"
      :tags-error="tagsError"
      :tags-href="tagsHref"
      :current-kind="currentKind"
      :now="now"
      @select="(name, kind) => $emit('select', name, kind)"
    />
    <span v-else-if="currentKind === 'commit'" :class="styles.branch" :title="branch"
      ><PynIcon name="commit" :class="styles.icon" /><span :class="styles.hidden"
        >Viewing commit </span
      ><span :class="styles.commit">{{ shortCommit(branch) }}</span></span
    >
    <span v-else :class="styles.branch"
      ><PynIcon :name="currentKind === 'tag' ? 'tag' : 'branch'" :class="styles.icon" />{{
        branch
      }}</span
    >
    <a v-if="branchesHref" :href="branchesHref" :class="styles.branches" data-branches-link>
      <PynIcon name="branch" :class="styles.icon" />
      <strong :class="styles.count">{{ branchCount ?? '' }}</strong>
      {{ branchCount === 1 ? 'Branch' : 'Branches' }}
    </a>
    <template v-if="showTags">
      <a v-if="tagsHref" :href="tagsHref" :class="styles.branches" data-tags-link>
        <PynIcon name="tag" :class="styles.icon" />
        <strong :class="styles.count">{{ tagCount ?? '' }}</strong>
        {{ tagCount === 1 ? 'Tag' : 'Tags' }}
      </a>
      <span
        v-else
        :class="[styles.branches, styles.unsupported]"
        title="Tags are not supported yet"
        data-tags-unsupported
      >
        <PynIcon name="tag" :class="styles.icon" />
        <strong :class="styles.count" aria-hidden="true">&ndash;</strong>
        Tags
        <span :class="styles.soon">Not supported yet</span>
      </span>
    </template>
    <div :class="$slots.default ? styles.path : styles.spacer"><slot /></div>
    <template v-if="files !== undefined">
      <span :class="styles.meta">{{ files }} {{ files === 1 ? 'file' : 'files' }}</span>
      <span v-if="updatedAt" :class="styles.meta" :title="formatDateTime(updatedAt)"
        >Last revision {{ formatAgo(updatedAt, now ?? new Date()) }}</span
      >
      <span v-else :class="styles.meta">No revisions yet</span>
    </template>
    <button v-if="goToFile" type="button" :class="styles.goto" @click="$emit('goToFile')">
      <PynIcon name="search" :class="styles.icon" />Go to file
    </button>
    <div v-if="$slots.actions" :class="styles.actions"><slot name="actions" /></div>
  </div>
</template>
