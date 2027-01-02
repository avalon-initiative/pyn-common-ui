<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import PynIcon from './PynIcon.vue'
import PynMarkdownEditor from './PynMarkdownEditor.vue'
import PynSwitch from './PynSwitch.vue'
import styles from '../styles/PynCommentForm.module.scss'
import { useT } from '../state/i18n.state'

const props = defineProps<{
  label?: string
  placeholder?: string
  help?: string
  submitLabel?: string
  rows?: number
  maxlength?: number
  busy?: boolean
  error?: string
  disabled?: boolean
  /** Allows submitting an empty text, for editing a description. */
  allowEmpty?: boolean
  /** Adds a Close button that emits `close` with the text, which may be empty. */
  canClose?: boolean
  /** Adds a Cancel button that emits `cancel`. */
  cancelable?: boolean
  /** Adds a second submit button with this label; it emits `altSubmit` with the text. */
  altSubmitLabel?: string
  /** Ctrl+Enter sends `altSubmit` instead of `submit`. */
  altOnEnter?: boolean
  /** A heading above the form, such as "Add a comment". */
  heading?: string
  /** Frames the text area and its help in a bordered card. */
  card?: boolean
  /** Adds the team-only switch, bound to `v-model:internal`. */
  internalToggle?: boolean
  /** With `name`, the repository the preview resolves links in. */
  owner?: string
  name?: string
}>()
const { t } = useT()
const body = defineModel<string>({ default: '' })
const internal = defineModel<boolean>('internal', { default: false })
const team = computed(() => props.internalToggle && internal.value)
const emit = defineEmits<{
  submit: [body: string]
  altSubmit: [body: string]
  close: [body: string]
  cancel: []
}>()

const empty = computed(() => !body.value.trim())
const canSubmit = computed(
  () => !props.busy && !props.disabled && (props.allowEmpty || !empty.value),
)
const headingId = useId()
const noteId = useId()
const area = ref<InstanceType<typeof PynMarkdownEditor> | null>(null)
defineExpose({ focus: () => area.value?.focus() })

function submit() {
  if (canSubmit.value) emit('submit', body.value)
}
function onEnter() {
  if (props.altOnEnter && props.altSubmitLabel) {
    if (canSubmit.value) emit('altSubmit', body.value)
  } else submit()
}
</script>

<template>
  <form
    :class="styles.form"
    :aria-labelledby="heading ? headingId : undefined"
    :data-team="team || undefined"
    data-comment-form
    @submit.prevent="submit"
  >
    <h2 v-if="heading" :id="headingId" :class="styles.heading">{{ heading }}</h2>
    <div
      :class="[card ? styles.card : styles.plain, team && styles.team]"
      :data-card="card || undefined"
    >
      <PynMarkdownEditor
        ref="area"
        v-model="body"
        :label="label ?? t('commentForm.label')"
        hide-label
        :placeholder="placeholder ?? t('commentForm.placeholder')"
        :help="help ?? t('commentForm.help')"
        :rows="rows ?? 5"
        :maxlength="maxlength"
        :disabled="disabled || busy"
        :owner="owner"
        :name="name"
        @submit="onEnter"
      />
    </div>
    <div v-if="internalToggle" :class="styles.visibility">
      <PynSwitch
        v-model="internal"
        :label="t('commentForm.internal.label')"
        :disabled="disabled || busy"
        :aria-describedby="noteId"
        data-internal-toggle
      />
      <p :id="noteId" :class="team ? styles.teamNote : styles.note" role="status">
        <PynIcon v-if="team" name="lock" />{{
          team ? t('commentForm.internal.on') : t('commentForm.internal.off')
        }}
      </p>
    </div>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div :class="styles.actions">
      <button
        v-if="cancelable"
        type="button"
        :class="styles.button"
        :disabled="busy"
        data-cancel
        @click="emit('cancel')"
      >
        {{ t('commentForm.cancel') }}
      </button>
      <button
        v-if="canClose"
        type="button"
        :class="styles.button"
        :disabled="busy || disabled"
        data-close
        @click="emit('close', body)"
      >
        <PynIcon name="pull-closed" :class="styles.closeIcon" />
        {{ empty ? t('commentForm.closePull') : t('commentForm.closeWithComment') }}
      </button>
      <slot name="actions" :body="body" :disabled="busy || disabled" />
      <button
        v-if="altSubmitLabel"
        type="button"
        :class="styles.button"
        :disabled="!canSubmit"
        data-alt-submit
        @click="emit('altSubmit', body)"
      >
        {{ altSubmitLabel }}
      </button>
      <button type="submit" :class="styles.submit" :disabled="!canSubmit" data-submit>
        {{ submitLabel ?? (team ? t('commentForm.internal.submit') : t('commentForm.submit')) }}
      </button>
    </div>
  </form>
</template>
