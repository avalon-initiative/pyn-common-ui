<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, ref, watch, type Ref } from 'vue'
import PynCommentForm from './PynCommentForm.vue'
import PynIcon from './PynIcon.vue'
import PynMarkdown from './PynMarkdown.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynDiffThread.module.scss'
import { useReveal } from '../state/reveal.state'
import { formatAgo } from '../utils/ago'
import { inCommentOrder } from '../utils/comment-order'
import { threadAnchor } from '../state/review.state'
import type { CommentOrder, PullThread } from '../types/pull-request.types'

const props = defineProps<{
  thread: PullThread
  owner: string
  name: string
  now?: Date
  canReply?: boolean
  canResolve?: boolean
  /** Shows where the thread started, for one outdated or on a line not shown. */
  showLine?: boolean
  /** Also names the file, for a thread on a path the diff does not list. */
  showPath?: boolean
  /** The thread a link names: its conversation starts open even when resolved. */
  targeted?: boolean
  busy?: boolean
  error?: string
  order?: CommentOrder
}>()
/** Reply form open; the app closes it after a successful reply. */
const replying = defineModel<boolean>('replying', { default: false })
const emit = defineEmits<{ reply: [body: string]; resolve: []; unresolve: [] }>()

const comments = computed(() => inCommentOrder(props.thread.comments, props.order))
/** The reply typed so far; an app that binds it can tell unsent text from none. */
const draft = defineModel<string>('draft', { default: '' })
const open = ref(!props.thread.resolved || props.targeted)
watch(
  () => props.targeted,
  (t) => t && (open.value = true),
)
const form = ref<InstanceType<typeof PynCommentForm> | null>(null)
const replyButton = ref<HTMLButtonElement | null>(null)
const toggle = ref<HTMLButtonElement | null>(null)
const resolveButton = ref<HTMLButtonElement | null>(null)
// The comment form exposes focus(), which is all useReveal calls.
useReveal(
  replying,
  form as unknown as Ref<HTMLElement | null>,
  replyButton,
  () => (draft.value = ''),
)

// The button pressed goes away, so focus moves to the toggle (resolved) or the Resolve button.
const lost = () => !document.activeElement || document.activeElement === document.body
watch(
  () => props.thread.resolved,
  async (r) => {
    open.value = !r
    await nextTick()
    if (lost()) (r ? toggle : resolveButton).value?.focus()
  },
)
</script>

<template>
  <article
    :id="threadAnchor(thread.id)"
    :class="styles.thread"
    :data-thread="thread.id"
    :data-resolved="thread.resolved || undefined"
    :data-outdated="thread.outdated || undefined"
    :aria-label="`Comments on ${thread.path} line ${thread.line ?? thread.original_line}`"
  >
    <header v-if="thread.resolved || thread.outdated || showLine || showPath" :class="styles.bar">
      <span v-if="showLine || showPath" :class="styles.where" data-where>
        <template v-if="showPath">{{ thread.path }}, </template>
        {{ thread.side === 'left' ? 'Base' : 'Head' }} line
        {{ thread.line ?? thread.original_line }}
      </span>
      <span v-if="thread.outdated" :class="styles.label" data-outdated-label>Outdated</span>
      <span v-if="thread.resolved" :class="styles.resolvedBy">
        <PynIcon name="check" />Resolved<template v-if="thread.resolved_by">
          by <strong><PynPerson :name="thread.resolved_by.user" /></strong
        ></template>
      </span>
      <button
        v-if="thread.resolved"
        type="button"
        :class="styles.toggle"
        ref="toggle"
        :aria-expanded="open"
        data-toggle
        @click="open = !open"
      >
        {{ open ? 'Hide' : 'Show' }} conversation
      </button>
    </header>
    <template v-if="open">
      <ol :class="styles.comments">
        <li v-for="c in comments" :key="c.id" :class="styles.comment" data-comment>
          <p :class="styles.head">
            <strong
              ><PynPerson :name="c.author.user" :identity="c.author" avatar size="sm"
            /></strong>
            <span :class="styles.when">{{ formatAgo(c.created_at, now ?? new Date()) }}</span>
          </p>
          <PynMarkdown :class="styles.body" :source="c.body" :owner="owner" :name="name" />
        </li>
      </ol>
      <div :class="styles.foot">
        <PynCommentForm
          v-if="replying"
          ref="form"
          v-model="draft"
          label="Reply"
          placeholder="Reply…"
          submit-label="Reply"
          :rows="3"
          cancelable
          :busy="busy"
          :error="error"
          @submit="emit('reply', $event)"
          @cancel="replying = false"
        />
        <template v-else>
          <button
            v-if="canReply"
            ref="replyButton"
            type="button"
            :class="styles.reply"
            data-reply
            @click="replying = true"
          >
            Reply…
          </button>
          <button
            v-if="canResolve && !thread.resolved"
            ref="resolveButton"
            type="button"
            :class="styles.button"
            :disabled="busy"
            data-resolve
            @click="emit('resolve')"
          >
            Resolve conversation
          </button>
          <button
            v-else-if="canResolve"
            type="button"
            :class="styles.button"
            :disabled="busy"
            data-unresolve
            @click="emit('unresolve')"
          >
            Unresolve conversation
          </button>
        </template>
      </div>
      <p v-if="error && !replying" :class="styles.error" role="alert">{{ error }}</p>
    </template>
  </article>
</template>
