<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynTokens.module.scss'
import { formatDate } from '../utils/datetime'
import { describeAccess, describeExpiry, describeGrant } from '../state/token.state'
import type { TokenInfo } from '../types/token.types'

defineProps<{ token: TokenInfo; busy?: boolean; ended?: boolean }>()
const emit = defineEmits<{ revoke: [string] }>()
</script>

<template>
  <li :class="styles.item">
    <div>
      <strong>{{ token.sign_in ? 'pyn login' : token.name }}</strong>
      <span v-if="token.revoked_at" :class="styles.meta"> · revoked</span>
      <span v-else-if="ended" :class="styles.meta"> · expired</span>
      <div v-if="token.description" :class="styles.meta">{{ token.description }}</div>
      <div :class="styles.meta">
        Owner <PynPerson :name="token.owner" account /> ·
        {{ describeAccess(token.repository_access) }}
        <template v-if="token.repository_access.repos?.length">
          ({{ token.repository_access.repos.join(', ') }})
        </template>
      </div>
      <div v-if="token.permissions.length" :class="styles.meta">
        {{ token.permissions.map(describeGrant).join(', ') }}
      </div>
      <div :class="styles.meta">
        Created {{ formatDate(token.created_at) }} · {{ describeExpiry(token) }} ·
        {{ token.last_used_at ? `last used ${formatDate(token.last_used_at)}` : 'never used' }}
      </div>
    </div>
    <button
      v-if="!ended"
      type="button"
      :class="styles.remove"
      :disabled="busy"
      @click="emit('revoke', token.id)"
    >
      Revoke
    </button>
  </li>
</template>
