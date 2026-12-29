<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import PynIcon from './PynIcon.vue'
import PynIssueTypeChip from './PynIssueTypeChip.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynSubIssues.module.scss'
import { useT } from '../state/i18n.state'
import {
  issueRefKey,
  issueRefText,
  issueTone,
  issueToneLabel,
  parseIssueRef,
  percentDone,
} from '../state/issue.state'
import type { IssueRef, SubIssue, SubIssueMove } from '../types/issue.types'

const props = defineProps<{
  /** The sub-issues the viewer may see, in order; progress counts these. */
  items: SubIssue[]
  /** The parent's repository; others are written `owner/repo#N`. */
  owner: string
  name: string
  /** Offers Add existing issue, remove and reorder. */
  canEdit?: boolean
  canCreate?: boolean
  busy?: boolean
  error?: string
}>()
const adding = defineModel<boolean>('adding', { default: false })
/** The typed issue to add; the app clears it once it is added. */
const reference = defineModel<string>('reference', { default: '' })
const emit = defineEmits<{
  add: [ref: IssueRef]
  remove: [ref: IssueRef]
  move: [move: SubIssueMove]
  create: []
}>()

const ICON = {
  open: 'issue',
  completed: 'check-circle',
  not_planned: 'issue-skipped',
  closed: 'check-circle',
} as const
const { t } = useT()
const done = computed(() => props.items.filter((i) => i.state === 'closed').length)
const percent = computed(() => percentDone(done.value, props.items.length))
const textOf = (i: IssueRef) => issueRefText(i, props.owner, props.name)
const refOf = ({ owner, name, number }: IssueRef) => ({ owner, name, number })

const tried = ref(false)
const problem = computed(() =>
  tried.value && !parseIssueRef(reference.value, props.owner, props.name)
    ? t('subIssues.reference.problem')
    : undefined,
)
watch([adding, reference], ([open, text]) => {
  if (!open || !text) tried.value = false
})

const root = ref<HTMLElement | null>(null)
const field = ref<InstanceType<typeof PynTextField> | null>(null)
async function open() {
  adding.value = true
  await nextTick()
  field.value?.focus()
}
async function cancel() {
  adding.value = false
  await nextTick()
  root.value?.querySelector<HTMLElement>('[data-add]')?.focus()
}
function add() {
  tried.value = true
  const found = parseIssueRef(reference.value, props.owner, props.name)
  if (found && !props.busy) emit('add', found)
}

/** The row and direction last moved, to give its button the focus back once the order changes. */
let moved: { key: string; by: -1 | 1 } | null = null
function move(at: number, by: -1 | 1) {
  const issue = props.items[at]!
  const before = props.items.filter((_, i) => i !== at)[at + by - 1]
  moved = { key: issueRefKey(issue), by }
  emit('move', { issue: refOf(issue), after: before ? refOf(before) : null })
}
watch(
  () => props.items.map(issueRefKey).join(' '),
  async () => {
    if (!moved) return
    const { key, by } = moved
    moved = null
    await nextTick()
    const row = [...(root.value?.querySelectorAll('[data-sub-issue]') ?? [])].find(
      (el) => el.getAttribute('data-sub-issue') === key,
    )
    const button = (d: number) =>
      row?.querySelector<HTMLButtonElement>(`[data-move="${d}"]:not(:disabled)`)
    ;(button(by) ?? button(-by))?.focus()
  },
)
</script>

<template>
  <section ref="root" :class="styles.panel">
    <header :class="styles.header">
      <h2 :class="styles.heading">{{ t('subIssues.heading') }}</h2>
      <span v-if="items.length" :class="styles.progress" data-progress>
        <span :class="styles.track" aria-hidden="true"
          ><span :class="styles.fill" :style="{ width: `${percent}%` }"
        /></span>
        {{ t('subIssues.progress', { done, total: items.length }) }}
      </span>
    </header>
    <ul v-if="items.length" :class="styles.rows" :aria-label="t('subIssues.list')">
      <li
        v-for="(i, at) in items"
        :key="issueRefKey(i)"
        :class="styles.row"
        :data-sub-issue="issueRefKey(i)"
      >
        <PynIcon :name="ICON[issueTone(i)]" :class="[styles.icon, styles[issueTone(i)]]" />
        <span :class="styles.hidden">{{ issueToneLabel(issueTone(i), t) }}</span>
        <span :class="styles.main">
          <a v-if="i.href" :href="i.href" :class="styles.title">{{ i.title }}</a>
          <span v-else :class="styles.title">{{ i.title }}</span>
          <span :class="styles.ref">{{ textOf(i) }}</span>
          <PynIssueTypeChip v-if="i.type" :type="i.type" />
        </span>
        <span v-if="canEdit" :class="styles.actions">
          <button
            type="button"
            :class="styles.action"
            :disabled="busy || at === 0"
            :aria-label="t('subIssues.moveUp', { issue: textOf(i) })"
            data-move="-1"
            @click="move(at, -1)"
          >
            <PynIcon name="arrow-up" />
          </button>
          <button
            type="button"
            :class="styles.action"
            :disabled="busy || at === items.length - 1"
            :aria-label="t('subIssues.moveDown', { issue: textOf(i) })"
            data-move="1"
            @click="move(at, 1)"
          >
            <PynIcon name="arrow-down" />
          </button>
          <button
            type="button"
            :class="styles.action"
            :disabled="busy"
            :aria-label="t('subIssues.remove', { issue: textOf(i) })"
            data-remove
            @click="emit('remove', refOf(i))"
          >
            <PynIcon name="close" />
          </button>
        </span>
      </li>
    </ul>
    <form v-if="canEdit && adding" :class="styles.form" novalidate @submit.prevent="add">
      <PynTextField
        ref="field"
        v-model="reference"
        :class="styles.field"
        :label="t('subIssues.reference.label')"
        :placeholder="t('subIssues.reference.placeholder')"
        :error="problem"
        autocomplete="off"
      />
      <button type="submit" :class="styles.button" :disabled="busy">
        {{ t('subIssues.submit') }}
      </button>
      <button type="button" :class="styles.button" @click="cancel">
        {{ t('subIssues.cancel') }}
      </button>
    </form>
    <div v-if="(canEdit && !adding) || canCreate" :class="styles.footer">
      <button v-if="canEdit && !adding" type="button" :class="styles.button" data-add @click="open">
        {{ t('subIssues.add') }}
      </button>
      <button
        v-if="canCreate"
        type="button"
        :class="styles.button"
        :disabled="busy"
        data-create
        @click="emit('create')"
      >
        {{ t('subIssues.create') }}
      </button>
    </div>
    <p v-if="busy" :class="styles.busy" aria-live="polite">{{ t('subIssues.updating') }}</p>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
  </section>
</template>
