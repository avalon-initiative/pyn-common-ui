<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PynButton from './PynButton.vue'
import PynTextField from './PynTextField.vue'
import styles from '../styles/PynContactForm.module.scss'
import { CONTACT_LIMITS, cleanContact, isContactEmail } from '../state/contact.state'
import { useT } from '../state/i18n.state'
import type { ContactDetails } from '../types/directory.types'

const props = defineProps<{
  /** The stored details. */
  contact: ContactDetails
  busy?: boolean
  error?: string
  success?: string
}>()
const emit = defineEmits<{ save: [contact: Required<ContactDetails>] }>()
const { t } = useT()

const fields = (c: ContactDetails) => ({
  email: c.email ?? '',
  phone: c.phone ?? '',
  chat: c.chat ?? '',
})
const form = ref(fields(props.contact))
const tried = ref(false)
watch(
  () => props.contact,
  (c) => {
    form.value = fields(c)
    tried.value = false
  },
)

const value = computed(() => cleanContact(form.value))
const emailError = computed(() =>
  tried.value && value.value.email && !isContactEmail(value.value.email)
    ? t('contactForm.emailInvalid')
    : undefined,
)

function save() {
  tried.value = true
  if (emailError.value || props.busy) return
  emit('save', value.value)
}
</script>

<template>
  <section :class="styles.page">
    <h2 :class="styles.heading">{{ t('contactForm.heading') }}</h2>
    <p :class="styles.note" data-audience>{{ t('contactForm.audience') }}</p>
    <p :class="styles.note">{{ t('contactForm.allOptional') }}</p>
    <form :class="styles.form" novalidate @submit.prevent="save">
      <PynTextField
        v-model="form.email"
        type="email"
        name="email"
        autocomplete="email"
        :label="t('contactForm.email')"
        :help="t('contactForm.emailHelp')"
        :error="emailError"
        :maxlength="CONTACT_LIMITS.email"
        :counter="false"
        :disabled="busy"
      />
      <PynTextField
        v-model="form.phone"
        type="tel"
        name="tel"
        autocomplete="tel"
        :label="t('contactForm.phone')"
        :maxlength="CONTACT_LIMITS.phone"
        :disabled="busy"
      />
      <PynTextField
        v-model="form.chat"
        name="chat"
        autocomplete="off"
        :label="t('contactForm.chat')"
        :help="t('contactForm.chatHelp')"
        :maxlength="CONTACT_LIMITS.chat"
        :disabled="busy"
      />
      <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
      <p v-if="success" :class="styles.success" role="status">{{ success }}</p>
      <div :class="styles.actions">
        <PynButton
          type="submit"
          :label="busy ? t('contactForm.saving') : t('contactForm.save')"
          :disabled="busy"
        />
      </div>
    </form>
  </section>
</template>
