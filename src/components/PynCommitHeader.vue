<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, onBeforeUnmount, ref } from 'vue'
import PynIcon from './PynIcon.vue'
import PynPerson from './PynPerson.vue'
import PynRefText from './PynRefText.vue'
import PynRowTime from './PynRowTime.vue'
import PynSignatureBadge from './PynSignatureBadge.vue'
import styles from '../styles/PynCommitHeader.module.scss'
import { agoTime, authoredAt, distinctCommitter } from '../state/commit.state'
import { shortHash } from '../state/history.state'
import { commitBody, commitSubject } from '../utils/commit-message'
import { copyText } from '../utils/copy'
import { pluralize } from '../utils/plural'
import type { Commit } from '../types/commit.types'

const props = withDefaults(
  defineProps<{
    commit: Commit
    /** Heading level of the subject. */
    level?: 1 | 2 | 3 | 4 | 5 | 6
    /** Where a parent's short hash links; omitted shows it as plain text. */
    parentHref?: (commit: string) => string
    /** Adds a Browse files link to the tree at this commit. */
    browseHref?: string
    now?: Date
  }>(),
  { level: 1 },
)
const emit = defineEmits<{ copy: [commit: string] }>()

const subject = computed(() => commitSubject(props.commit.message))
const body = computed(() => commitBody(props.commit.message))
const committer = computed(() => distinctCommitter(props.commit))
const clock = () => props.now ?? new Date()
const short = computed(() => shortHash(props.commit.id))

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  if (!(await copyText(props.commit.id))) return
  copied.value = true
  emit('copy', props.commit.id)
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 2000)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <header :class="styles.header">
    <div :class="styles.top">
      <component :is="`h${level}`" :class="[styles.title, !subject && styles.untitled]"
        ><PynRefText :text="subject || 'No commit message'"
      /></component>
      <a v-if="browseHref" :href="browseHref" :class="styles.browse">
        <PynIcon name="code" />Browse files
      </a>
    </div>
    <pre v-if="body" :class="styles.body" data-body><PynRefText :text="body" /></pre>
    <div :class="styles.bar">
      <div :class="styles.people">
        <span :class="styles.who" data-author>
          <strong>
            <PynPerson
              :name="commit.author.name"
              :current="commit.author_current"
              :identity="commit.author_public"
            />
          </strong>
          authored
          <PynRowTime :time="agoTime(authoredAt(commit), clock())" />
        </span>
        <span v-if="committer" :class="styles.who" data-committer>
          and <strong><PynPerson :name="committer.name" /></strong> committed
          <PynRowTime :time="agoTime(commit.created_at, clock())" />
        </span>
        <PynSignatureBadge :verification="commit.verification" />
      </div>
      <dl :class="styles.ids">
        <div v-if="commit.parents.length" :class="styles.id" data-parents>
          <dt>{{ pluralize(commit.parents.length, 'parent') }}</dt>
          <dd :class="styles.hashes">
            <template v-for="(p, i) in commit.parents" :key="p">
              <span v-if="i" aria-hidden="true">+</span>
              <a
                v-if="parentHref"
                :href="parentHref(p)"
                :class="[styles.hash, styles.hashLink]"
                :title="`View parent commit ${p}`"
                >{{ shortHash(p) }}</a
              >
              <code v-else :class="styles.hash" :title="p">{{ shortHash(p) }}</code>
            </template>
          </dd>
        </div>
        <div :class="styles.id" data-commit>
          <dt>commit</dt>
          <dd :class="styles.hashes">
            <code :class="styles.hash" :title="commit.id">{{ short }}</code>
            <button
              type="button"
              :class="styles.copy"
              :aria-label="`Copy commit ${short}`"
              :title="copied ? 'Copied' : 'Copy the full commit hash'"
              @click="copy"
            >
              <PynIcon :name="copied ? 'check' : 'copy'" />
            </button>
          </dd>
        </div>
      </dl>
    </div>
  </header>
</template>
