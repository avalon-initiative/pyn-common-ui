<script setup lang="ts">
import styles from '../styles/PynPasswordReset.module.scss'
import { useT } from '../state/i18n.state'
import type { PasswordResetLink } from '../types/password-reset.types'

withDefaults(
  defineProps<{
    /** Shown only when the server has password reset on. */
    forgotPasswordHref?: string
    supportLink?: PasswordResetLink
    signInHref?: string
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  }>(),
  { headingLevel: 1 },
)
const emit = defineEmits<{ back: [] }>()
const { t } = useT()
</script>

<template>
  <div :class="styles.page">
    <component :is="`h${headingLevel}`" :class="styles.title">{{
      t('passwordReset.trouble.title')
    }}</component>
    <div :class="styles.card">
      <p :class="styles.hint">{{ t('passwordReset.trouble.intro') }}</p>
      <ul :class="styles.options">
        <li v-if="forgotPasswordHref">
          <a :href="forgotPasswordHref" :class="styles.anchor" data-forgot>{{
            t('passwordReset.trouble.forgot')
          }}</a>
        </li>
        <li>{{ t('passwordReset.trouble.check') }}</li>
        <li>
          {{ t('passwordReset.trouble.contact') }}
          <a v-if="supportLink" :href="supportLink.href" :class="styles.anchor" data-support>{{
            supportLink.label ?? t('passwordReset.trouble.support')
          }}</a>
        </li>
      </ul>
    </div>
    <p :class="styles.aside">
      <a v-if="signInHref" :href="signInHref" :class="styles.anchor">{{
        t('passwordReset.trouble.backToSignIn')
      }}</a>
      <button v-else type="button" :class="styles.link" @click="emit('back')">
        {{ t('passwordReset.trouble.backToSignIn') }}
      </button>
    </p>
  </div>
</template>
