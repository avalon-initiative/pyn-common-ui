<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import styles from '../styles/PynIdentities.module.scss'
import { formatDate } from '../utils/datetime'
import type { ExternalIdentity, ExternalProvider } from '../types/auth.types'

defineProps<{
  identities: ExternalIdentity[]
  /** The server's external sign-in; null when none is configured. */
  provider: ExternalProvider | null
  busy?: boolean
  error?: string
}>()

const emit = defineEmits<{
  link: []
  unlink: [string]
}>()
</script>

<template>
  <section :class="styles.page">
    <h2 :class="styles.heading">Linked Sign-In</h2>
    <p v-if="provider" :class="styles.note">
      Link {{ provider.name }} to sign in with it. Passwords, tokens and SSH keys keep working.
    </p>
    <p v-else :class="styles.note" data-no-provider>
      This server has no external sign-in, such as a company account, set up. An administrator can
      add one; until then, sign in as you do now.
    </p>

    <ul v-if="identities.length" :class="styles.list">
      <li v-for="i in identities" :key="i.id" :class="styles.item">
        <div>
          <strong>{{ i.email || i.subject }}</strong>
          <div :class="styles.meta">{{ i.issuer }}</div>
          <div :class="styles.meta">
            Linked {{ formatDate(i.created_at) }} ·
            {{
              i.last_sign_in_at ? `last signed in ${formatDate(i.last_sign_in_at)}` : 'never used'
            }}
          </div>
        </div>
        <button type="button" :class="styles.remove" :disabled="busy" @click="emit('unlink', i.id)">
          Unlink
        </button>
      </li>
    </ul>
    <p v-else-if="provider" :class="styles.empty">Nothing linked yet.</p>

    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <button
      v-if="provider"
      type="button"
      :class="styles.primary"
      :disabled="busy"
      @click="emit('link')"
    >
      Link {{ provider.name }}
    </button>
  </section>
</template>
