<script setup lang="ts">
import PynPerson from './PynPerson.vue'
import styles from '../styles/PynTokens.module.scss'
import { useT } from '../state/i18n.state'
import { formatDate } from '../utils/datetime'
import { describeAccess, describeExpiry, describeGrant } from '../state/token.state'
import type { TokenInfo } from '../types/token.types'

defineProps<{ token: TokenInfo; busy?: boolean; ended?: boolean }>()
const emit = defineEmits<{ revoke: [string] }>()
const { t } = useT()
</script>

<template>
  <li :class="styles.item">
    <div>
      <strong>{{ token.sign_in ? t('tokens.item.signInName') : token.name }}</strong>
      <span v-if="token.revoked_at" :class="styles.meta"> · {{ t('tokens.item.revoked') }}</span>
      <span v-else-if="ended" :class="styles.meta"> · {{ t('tokens.item.expired') }}</span>
      <div v-if="token.description" :class="styles.meta">{{ token.description }}</div>
      <div :class="styles.meta">
        {{ t('tokens.item.owner') }} <PynPerson :name="token.owner" account /> ·
        {{ describeAccess(token.repository_access) }}
        <template v-if="token.repository_access.repos?.length">
          ({{ token.repository_access.repos.join(', ') }})
        </template>
      </div>
      <div v-if="token.permissions.length" :class="styles.meta">
        {{ token.permissions.map(describeGrant).join(', ') }}
      </div>
      <div :class="styles.meta">
        {{ t('tokens.item.created') }} {{ formatDate(token.created_at) }} ·
        {{ describeExpiry(token) }} ·
        {{
          token.last_used_at
            ? t('tokens.item.lastUsed', { date: formatDate(token.last_used_at) })
            : t('tokens.item.neverUsed')
        }}
      </div>
    </div>
    <button
      v-if="!ended"
      type="button"
      :class="styles.remove"
      :disabled="busy"
      @click="emit('revoke', token.id)"
    >
      {{ t('tokens.item.revoke') }}
    </button>
  </li>
</template>
