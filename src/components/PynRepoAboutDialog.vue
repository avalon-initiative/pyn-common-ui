<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { ref, useId, watch } from 'vue'
import PynDialog from './PynDialog.vue'
import PynRepoLinksInput from './PynRepoLinksInput.vue'
import PynTextField from './PynTextField.vue'
import PynTopicsInput from './PynTopicsInput.vue'
import styles from '../styles/PynRepoAboutDialog.module.scss'
import type { RepoAboutValue, RepoLink } from '../types/repo.types'

const props = withDefaults(
  defineProps<{
    open: boolean
    description?: string | null
    topics?: string[]
    links?: RepoLink[]
    /** Character limit of the description. */
    descriptionMax?: number
    busy?: boolean
    error?: string
  }>(),
  { description: null, topics: () => [], links: () => [], descriptionMax: 350 },
)
const emit = defineEmits<{ save: [value: RepoAboutValue]; cancel: [] }>()

const id = useId()
const draftDescription = ref('')
const draftTopics = ref<string[]>([])
const draftLinks = ref<RepoLink[]>([])
const topicsInput = ref<InstanceType<typeof PynTopicsInput> | null>(null)
const linksInput = ref<InstanceType<typeof PynRepoLinksInput> | null>(null)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    draftDescription.value = props.description ?? ''
    draftTopics.value = [...props.topics]
    draftLinks.value = props.links.map((l) => ({ ...l }))
  },
  { immediate: true },
)

function submit() {
  if (props.busy) return
  if (topicsInput.value && !topicsInput.value.commit()) {
    topicsInput.value.focus()
    return
  }
  const saved = linksInput.value?.check()
  if (!saved) return
  emit('save', {
    description: draftDescription.value.trim(),
    topics: [...draftTopics.value],
    links: saved,
  })
}

function cancel() {
  if (!props.busy) emit('cancel')
}
</script>

<template>
  <PynDialog :open="open" title="Edit repository details" size="lg" @close="cancel">
    <form :id="`${id}-form`" :class="styles.form" novalidate @submit.prevent="submit">
      <PynTextField
        v-model="draftDescription"
        label="Description"
        :maxlength="descriptionMax"
        autocomplete="off"
        :disabled="busy"
        data-about-description
      />
      <PynTopicsInput ref="topicsInput" v-model="draftTopics" :disabled="busy" />
      <PynRepoLinksInput ref="linksInput" v-model="draftLinks" :disabled="busy" />
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    </form>
    <template #footer>
      <button type="button" :class="styles.cancel" :disabled="busy" @click="cancel">Cancel</button>
      <button
        type="submit"
        :form="`${id}-form`"
        :class="styles.save"
        :disabled="busy"
        :aria-busy="busy || undefined"
        data-about-save
      >
        {{ busy ? 'Saving…' : 'Save changes' }}
      </button>
    </template>
  </PynDialog>
</template>
