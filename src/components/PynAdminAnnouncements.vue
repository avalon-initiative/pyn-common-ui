<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, reactive, ref, useId, watch } from 'vue'
import PynLoadMore from './PynLoadMore.vue'
import PynEmptyState from './PynEmptyState.vue'
import PynSwitch from './PynSwitch.vue'
import PynTextArea from './PynTextArea.vue'
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynAdminAnnouncements.module.scss'
import { formatAgo } from '../utils/ago'
import { formatDateTime } from '../utils/datetime'
import { useReveal } from '../state/reveal.state'
import { isWebLink } from '../state/profile.state'
import {
  ANNOUNCEMENT_EXPIRY_DEFAULT_HOURS,
  ANNOUNCEMENT_EXPIRY_MAX_HOURS,
  ANNOUNCEMENT_TITLE_MAX,
  announcementBodyProblem,
  announcementExpiryProblem,
  announcementLinkProblem,
  announcementTitleProblem,
  expiryFields,
  expiryHours,
  expiryText,
  hoursLeft,
  type ExpiryUnit,
} from '../state/announcement.state'
import type {
  Announcement,
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
} from '../types/dashboard.types'

const props = defineProps<{
  /** Newest first. */
  announcements: Announcement[]
  busy?: boolean
  error?: string
  /** Shows Load more, which emits `more`. */
  hasMore?: boolean
  now?: Date
  /** The announcement page each title links to; without it, titles link to `link`. */
  announcementHref?: (announcement: Announcement) => string
}>()
const emit = defineEmits<{
  /** `body` left out when blank; `expires_in_hours` left out for the 7-day default, `null` for never. */
  add: [request: CreateAnnouncementRequest]
  /** Only the changed fields; `expires_in_hours` only when the expiry was changed. */
  update: [announcement: Announcement, changes: UpdateAnnouncementRequest]
  /** Edit was pressed; the app sets `editing` to the announcement read by id, so the body is filled in. */
  edit: [announcement: Announcement]
  remove: [announcement: Announcement]
  more: []
  cancel: []
}>()
/** Add form open; the app closes it once the announcement is published. */
const adding = defineModel<boolean>('adding', { default: false })
/** The announcement the form edits; the app clears it once the change is saved, Cancel clears it too. */
const editing = defineModel<Announcement | null>('editing', { default: null })

const id = useId()
const DEFAULT = expiryFields(ANNOUNCEMENT_EXPIRY_DEFAULT_HOURS)
const blank = () => ({
  title: '',
  body: '',
  link: '',
  never: false,
  amount: DEFAULT.amount as number | string,
  unit: DEFAULT.unit as ExpiryUnit,
})
const form = reactive(blank())
const tried = ref(false)
// In edit mode the expiry is sent only once one of its controls changes.
const expiryTouched = ref(false)
const field = ref<HTMLInputElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)
const open = computed(() => adding.value || !!editing.value)

function reset() {
  Object.assign(form, blank())
  tried.value = false
  expiryTouched.value = false
}
useReveal(open, field, button, reset)

watch(
  editing,
  (a) => {
    if (!a) return
    reset()
    const left =
      a.expires_at && !a.expired ? hoursLeft(a.expires_at, props.now ?? new Date()) : null
    Object.assign(form, {
      title: a.title,
      body: a.body ?? '',
      link: a.link ?? '',
      never: a.expires_at === null,
      ...expiryFields(left ?? ANNOUNCEMENT_EXPIRY_DEFAULT_HOURS),
    })
  },
  { immediate: true },
)

const checksExpiry = computed(() => !form.never && (!editing.value || expiryTouched.value))
const titleProblem = computed(() => (tried.value ? announcementTitleProblem(form.title) : null))
const bodyProblem = computed(() => (tried.value ? announcementBodyProblem(form.body) : null))
const linkProblem = computed(() => (tried.value ? announcementLinkProblem(form.link) : null))
const expiryProblem = computed(() =>
  tried.value && checksExpiry.value ? announcementExpiryProblem(form.amount, form.unit) : null,
)
const expiryNote = computed(() => {
  const a = editing.value
  if (!a || expiryTouched.value || a.expires_at === undefined) return ''
  return a.expired
    ? `${expiryText(a)}. Set a new expiry to show it again.`
    : `${expiryText(a)}. Changing this sets a new expiry from now.`
})
const maxAmount = computed(() =>
  form.unit === 'days' ? ANNOUNCEMENT_EXPIRY_MAX_HOURS / 24 : ANNOUNCEMENT_EXPIRY_MAX_HOURS,
)

function submit() {
  tried.value = true
  if (
    announcementTitleProblem(form.title) ||
    announcementBodyProblem(form.body) ||
    announcementLinkProblem(form.link) ||
    (checksExpiry.value && announcementExpiryProblem(form.amount, form.unit))
  )
    return
  const title = form.title.trim()
  const body = form.body.trim() ? form.body : null
  const link = form.link.trim() || null
  const hours = form.never ? null : expiryHours(form.amount, form.unit)
  const a = editing.value
  if (a) {
    const changes: UpdateAnnouncementRequest = {}
    if (title !== a.title) changes.title = title
    if (body !== (a.body ?? null)) changes.body = body
    if (link !== a.link) changes.link = link
    if (expiryTouched.value) changes.expires_in_hours = hours
    emit('update', a, changes)
    return
  }
  const request: CreateAnnouncementRequest = { title, link }
  if (body !== null) request.body = body
  if (hours !== ANNOUNCEMENT_EXPIRY_DEFAULT_HOURS) request.expires_in_hours = hours
  emit('add', request)
}

function cancel() {
  adding.value = false
  editing.value = null
  emit('cancel')
}

function startEdit(a: Announcement) {
  adding.value = false
  emit('edit', a)
}
</script>

<template>
  <section :class="styles.page">
    <p v-if="error && !open" :class="styles.error" role="alert">{{ error }}</p>
    <form
      v-if="open"
      :class="styles.form"
      :aria-labelledby="`${id}-heading`"
      novalidate
      data-announcement-form
      @submit.prevent="submit"
    >
      <h3 :id="`${id}-heading`" :class="styles.subheading">
        {{ editing ? 'Edit Announcement' : 'New Announcement' }}
      </h3>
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
      <PynTextArea
        v-model="form.body"
        label="Body"
        optional
        placeholder="Add the details"
        help="Markdown is supported. The dashboard shows the start of it; the whole body is on the announcement's page."
        :rows="8"
        :error="bodyProblem ?? undefined"
        :disabled="busy"
        data-announcement-body
        @submit="submit"
      />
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
      <fieldset :class="styles.expiry" data-expiry-field>
        <legend :class="styles.legend">Expires in</legend>
        <div :class="styles.amount">
          <input
            v-model="form.amount"
            :class="[styles.input, styles.number]"
            type="number"
            min="1"
            :max="maxAmount"
            step="1"
            inputmode="numeric"
            aria-label="Amount"
            :disabled="busy || form.never"
            :aria-invalid="expiryProblem ? 'true' : undefined"
            :aria-describedby="
              [expiryProblem && `${id}-expiry`, expiryNote && `${id}-expiry-note`]
                .filter(Boolean)
                .join(' ') || undefined
            "
            data-expiry-amount
            @input="expiryTouched = true"
          />
          <select
            v-model="form.unit"
            :class="[styles.input, styles.unit]"
            aria-label="Unit"
            :disabled="busy || form.never"
            data-expiry-unit
            @change="expiryTouched = true"
          >
            <option value="hours">hours</option>
            <option value="days">days</option>
          </select>
        </div>
        <PynSwitch
          v-model="form.never"
          label="Never expires"
          :disabled="busy"
          data-never
          @update:model-value="expiryTouched = true"
        />
        <span v-if="expiryProblem" :id="`${id}-expiry`" :class="styles.message">{{
          expiryProblem
        }}</span>
        <span v-if="expiryNote" :id="`${id}-expiry-note`" :class="styles.hint" data-expiry-note>{{
          expiryNote
        }}</span>
        <span v-else-if="!editing" :class="styles.hint"
          >An expired announcement leaves every dashboard; administrators still see it here.</span
        >
      </fieldset>
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <div :class="styles.actions">
        <button type="submit" :class="styles.primary" :disabled="busy">
          {{ editing ? 'Save changes' : 'Publish announcement' }}
        </button>
        <button type="button" :class="styles.cancel" @click="cancel">Cancel</button>
      </div>
    </form>
    <button v-else ref="button" type="button" :class="styles.primary" @click="adding = true">
      New announcement
    </button>

    <ul v-if="announcements.length" :class="styles.list" aria-label="Announcements">
      <li
        v-for="a in announcements"
        :key="a.id"
        :class="styles.item"
        :data-expired="a.expired || undefined"
        data-announcement
      >
        <div :class="styles.what">
          <span :class="styles.heading">
            <a
              v-if="announcementHref"
              :href="announcementHref(a)"
              :class="styles.title"
              data-announcement-title
              >{{ a.title }}</a
            >
            <a
              v-else-if="a.link && isWebLink(a.link)"
              :href="a.link"
              :class="styles.title"
              rel="noopener noreferrer"
              >{{ a.title }}</a
            >
            <strong v-else :class="styles.plain">{{ a.title }}</strong>
            <span v-if="a.expired" :class="styles.expired" data-expired-label>Expired</span>
          </span>
          <span :class="styles.meta"
            >by <PynPerson :name="a.created_by" /> ·
            <time :datetime="a.created_at" :title="formatDateTime(a.created_at)">{{
              formatAgo(a.created_at, now ?? new Date())
            }}</time><template v-if="expiryText(a)">
              ·
              <time v-if="a.expires_at" :datetime="a.expires_at" data-expiry>{{
                expiryText(a)
              }}</time><span v-else data-expiry>{{ expiryText(a) }}</span></template
            ></span
          >
        </div>
        <div :class="styles.rowActions">
          <button
            type="button"
            :class="styles.cancel"
            :disabled="busy"
            :aria-label="`Edit announcement ${a.title}`"
            data-edit
            @click="startEdit(a)"
          >
            Edit
          </button>
          <button
            type="button"
            :class="styles.danger"
            :disabled="busy"
            :aria-label="`Remove announcement ${a.title}`"
            data-remove
            @click="emit('remove', a)"
          >
            Remove
          </button>
        </div>
      </li>
    </ul>
    <PynEmptyState
      v-else
      compact
      :heading-level="3"
      title="No announcements"
      description="Announcements appear on every signed-in user's dashboard."
    />
    <PynLoadMore v-if="hasMore && announcements.length" :busy="busy" @more="emit('more')" />
  </section>
</template>
