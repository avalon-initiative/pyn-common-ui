<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import PynDiffStat from './PynDiffStat.vue'
import PynEditableTitle from './PynEditableTitle.vue'
import PynIcon from './PynIcon.vue'
import PynPerson from './PynPerson.vue'
import PynPullStateChip from './PynPullStateChip.vue'
import styles from '../styles/PynPullRequestHeader.module.scss'
import { useT } from '../state/i18n.state'
import { pullWhen } from '../state/pull-request.state'
import { copyText } from '../utils/copy'
import { formatAgo } from '../utils/ago'
import type { PullRequestSummary } from '../types/pull-request.types'

const props = defineProps<{
  pull: PullRequestSummary
  now?: Date
  /** Shows the edit button beside the title; it opens an inline editor and emits `editTitle`. */
  editable?: boolean
  titleSaving?: boolean
  titleError?: string
}>()
const emit = defineEmits<{ editTitle: []; saveTitle: [title: string] }>()

const editing = defineModel<boolean>('editing', { default: false })
const typed = defineModel<string>('draft', { default: '' })

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
async function copyBranch() {
  copied.value = await copyText(props.pull.head)
  clearTimeout(timer)
  if (copied.value) timer = setTimeout(() => (copied.value = false), 2000)
}
onBeforeUnmount(() => clearTimeout(timer))
const { t } = useT()
const when = () => pullWhen(props.pull, t)
</script>

<template>
  <header :class="styles.header">
    <PynEditableTitle
      v-model:editing="editing"
      v-model:draft="typed"
      :title="pull.title"
      :editable="editable"
      :saving="titleSaving"
      :error="titleError"
      @edit-title="emit('editTitle')"
      @save-title="emit('saveTitle', $event)"
    />
    <div :class="styles.meta">
      <PynPullStateChip :state="pull.state" :draft="pull.draft" />
      <span :class="styles.author">
        <strong><PynPerson :name="pull.author.user" :identity="pull.author" /></strong>
        {{ when().verb }} {{ formatAgo(when().at, now ?? new Date()) }}
      </span>
      <span :class="styles.branches" data-branches>
        <code :class="styles.branch" data-base>{{ pull.base }}</code>
        <PynIcon name="arrow-left" :class="styles.arrow" />
        <span :class="styles.branch"
          ><code data-head>{{ pull.head }}</code>
          <button
            type="button"
            :class="styles.copy"
            :aria-label="copied ? t('pullRequestHeader.copied') : t('pullRequestHeader.copyBranch')"
            :title="copied ? t('pullRequestHeader.copied') : t('pullRequestHeader.copyBranch')"
            @click="copyBranch"
          >
            <PynIcon :name="copied ? 'check' : 'copy'" />
          </button>
        </span>
      </span>
      <PynDiffStat :additions="pull.additions" :deletions="pull.deletions" />
    </div>
  </header>
</template>
