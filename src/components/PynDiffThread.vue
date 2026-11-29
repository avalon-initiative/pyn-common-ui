<script setup lang="ts">
import { ref, watch } from 'vue'
import PynCommentForm from './PynCommentForm.vue'
import PynIcon from './PynIcon.vue'
import PynMarkdown from './PynMarkdown.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynDiffThread.module.scss'
import { formatAgo } from '../utils/ago'
import type { PullThread } from '../types/pull-request.types'

const props = defineProps<{
  thread: PullThread
  owner: string
  name: string
  now?: Date
  canReply?: boolean
  canResolve?: boolean
  /** Shows where the thread started, for one outdated or on a line not shown. */
  showLine?: boolean
  busy?: boolean
  error?: string
}>()
/** Reply form open; the app closes it after a successful reply. */
const replying = defineModel<boolean>('replying', { default: false })
const emit = defineEmits<{ reply: [body: string]; resolve: []; unresolve: [] }>()

const draft = ref('')
const open = ref(!props.thread.resolved)
watch(
  () => props.thread.resolved,
  (r) => (open.value = !r),
)
watch(replying, (r) => !r && (draft.value = ''))
</script>

<template>
  <article
    :class="styles.thread"
    :data-thread="thread.id"
    :data-resolved="thread.resolved || undefined"
    :data-outdated="thread.outdated || undefined"
    :aria-label="`Comments on ${thread.path} line ${thread.line ?? thread.original_line}`"
  >
    <header v-if="thread.resolved || thread.outdated || showLine" :class="styles.bar">
      <span v-if="showLine" :class="styles.where">
        {{ thread.side === 'left' ? 'Base' : 'Head' }} line
        {{ thread.line ?? thread.original_line }}
      </span>
      <span v-if="thread.outdated" :class="styles.label" data-outdated-label>Outdated</span>
      <span v-if="thread.resolved" :class="styles.resolvedBy">
        <PynIcon name="check" />Resolved<template v-if="thread.resolved_by">
          by <strong>{{ thread.resolved_by.user }}</strong></template
        >
      </span>
      <button
        v-if="thread.resolved"
        type="button"
        :class="styles.toggle"
        :aria-expanded="open"
        data-toggle
        @click="open = !open"
      >
        {{ open ? 'Hide' : 'Show' }} conversation
      </button>
    </header>
    <template v-if="open">
      <ol :class="styles.comments">
        <li v-for="c in thread.comments" :key="c.id" :class="styles.comment" data-comment>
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
            type="button"
            :class="styles.reply"
            data-reply
            @click="replying = true"
          >
            Reply…
          </button>
          <button
            v-if="canResolve && !thread.resolved"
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
