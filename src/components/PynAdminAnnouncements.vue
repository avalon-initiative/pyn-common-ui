<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import PynEmptyState from './PynEmptyState.vue'
import styles from '../styles/PynAdminAnnouncements.module.scss'
import { formatAgo } from '../utils/ago'
import { formatDateTime } from '../utils/datetime'
import { useReveal } from '../state/reveal.state'
import {
  ANNOUNCEMENT_TITLE_MAX,
  announcementLinkProblem,
  announcementTitleProblem,
} from '../state/announcement.state'
import type { Announcement, CreateAnnouncementRequest } from '../types/dashboard.types'

defineProps<{
  /** Newest first. */
  announcements: Announcement[]
  busy?: boolean
  error?: string
  /** Shows Load more, which emits `more`. */
  hasMore?: boolean
  now?: Date
}>()
const emit = defineEmits<{
  add: [CreateAnnouncementRequest]
  remove: [Announcement]
  more: []
  cancel: []
}>()
/** Add form open; the app closes it once the announcement is published. */
const adding = defineModel<boolean>('adding', { default: false })

const id = useId()
const form = reactive({ title: '', link: '' })
const tried = ref(false)
const field = ref<HTMLInputElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)
useReveal(adding, field, button, () => {
  Object.assign(form, { title: '', link: '' })
  tried.value = false
})

const titleProblem = computed(() => (tried.value ? announcementTitleProblem(form.title) : null))
const linkProblem = computed(() => (tried.value ? announcementLinkProblem(form.link) : null))

function add() {
  tried.value = true
  if (announcementTitleProblem(form.title) || announcementLinkProblem(form.link)) return
  emit('add', { title: form.title.trim(), link: form.link.trim() || null })
}

function cancel() {
  adding.value = false
  emit('cancel')
}
</script>

<template>
  <section :class="styles.page">
    <p v-if="error && !adding" :class="styles.error" role="alert">{{ error }}</p>
    <form v-if="adding" :class="styles.form" novalidate @submit.prevent="add">
      <h3 :class="styles.subheading">New announcement</h3>
      <label :class="styles.field"
        >Title
        <input
          ref="field"
          v-model="form.title"
          :class="styles.input"
          type="text"
          :maxlength="ANNOUNCEMENT_TITLE_MAX"
          required
          :disabled="busy"
          :aria-invalid="titleProblem ? 'true' : undefined"
          :aria-describedby="titleProblem ? `${id}-title` : `${id}-title-hint`"
        />
        <span v-if="titleProblem" :id="`${id}-title`" :class="styles.message">{{
          titleProblem
        }}</span>
        <span v-else :id="`${id}-title-hint`" :class="styles.hint"
          >Plain text, shown to every signed-in user on their dashboard.</span
        >
      </label>
      <label :class="styles.field"
        >Link (optional)
        <input
          v-model="form.link"
          :class="styles.input"
          type="url"
          inputmode="url"
          autocapitalize="none"
          spellcheck="false"
          placeholder="https://"
          :disabled="busy"
          :aria-invalid="linkProblem ? 'true' : undefined"
          :aria-describedby="linkProblem ? `${id}-link` : undefined"
        />
        <span v-if="linkProblem" :id="`${id}-link`" :class="styles.message">{{ linkProblem }}</span>
      </label>
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <div :class="styles.actions">
        <button type="submit" :class="styles.primary" :disabled="busy">Publish announcement</button>
        <button type="button" :class="styles.cancel" @click="cancel">Cancel</button>
      </div>
    </form>
    <button v-else ref="button" type="button" :class="styles.primary" @click="adding = true">
      New announcement
    </button>

    <ul v-if="announcements.length" :class="styles.list" aria-label="Announcements">
      <li v-for="a in announcements" :key="a.id" :class="styles.item" data-announcement>
        <div :class="styles.what">
          <a v-if="a.link" :href="a.link" :class="styles.title" rel="noopener noreferrer">{{
            a.title
          }}</a>
          <strong v-else :class="styles.plain">{{ a.title }}</strong>
          <span :class="styles.meta"
            >by {{ a.created_by }} ·
            <time :datetime="a.created_at" :title="formatDateTime(a.created_at)">{{
              formatAgo(a.created_at, now ?? new Date())
            }}</time></span
          >
        </div>
        <button
          type="button"
          :class="styles.danger"
          :disabled="busy"
          :aria-label="`Remove announcement ${a.title}`"
          @click="emit('remove', a)"
        >
          Remove
        </button>
      </li>
    </ul>
    <PynEmptyState
      v-else
      compact
      :heading-level="3"
      title="No announcements"
      description="Announcements appear on every signed-in user's dashboard."
    />
    <button
      v-if="hasMore && announcements.length"
      type="button"
      :class="styles.cancel"
      :disabled="busy"
      @click="emit('more')"
    >
      Load more
    </button>
  </section>
</template>
