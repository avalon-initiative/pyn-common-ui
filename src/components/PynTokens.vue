<script setup lang="ts">
import { computed } from 'vue'
import PynButton from './PynButton.vue'
import PynFolded from './PynFolded.vue'
import PynTokenItem from './PynTokenItem.vue'
import styles from '../styles/PynTokens.module.scss'
import { useT } from '../state/i18n.state'
import { tokenEnded } from '../state/token.state'
import type { TokenInfo } from '../types/token.types'

const props = defineProps<{
  tokens: TokenInfo[]
  secret?: string
  /** Link to the page that makes a token; without it the button only emits `new`. */
  newHref?: string
  /** Link to the coding agents page, shown in the introduction. */
  agentsHref?: string
  /** Reference time for expiry; defaults to the current time. */
  now?: Date
  busy?: boolean
  error?: string
}>()

const emit = defineEmits<{
  new: []
  revoke: [string]
  dismiss: []
}>()

const { t } = useT()
const lists = computed(() => {
  const at = props.now ?? new Date()
  return (['own', 'signIns'] as const).map((key) => {
    const mine = props.tokens.filter((x) => x.sign_in === (key === 'signIns'))
    return {
      key,
      title: key === 'own' ? t('tokens.own.title') : t('tokens.signIns.title'),
      empty: key === 'own' ? t('tokens.own.empty') : t('tokens.signIns.empty'),
      live: mine.filter((x) => !tokenEnded(x, at)),
      ended: mine.filter((x) => tokenEnded(x, at)),
    }
  })
})
</script>

<template>
  <section :class="styles.page">
    <div :class="styles.head">
      <h2 :class="styles.heading">{{ t('tokens.title') }}</h2>
      <PynButton :label="t('tokens.generate')" :href="newHref" @click="emit('new')" />
    </div>
    <p :class="styles.note">
      {{ t('tokens.intro') }}
      <a v-if="agentsHref" :href="agentsHref" :class="styles.link" data-agents-link>{{
        t('tokens.agentsLink')
      }}</a>
    </p>

    <div v-if="secret" :class="styles.secret" role="status">
      <strong>{{ t('tokens.secret.message') }}</strong>
      <code :class="styles.code">{{ secret }}</code>
      <button type="button" :class="styles.remove" @click="emit('dismiss')">
        {{ t('tokens.secret.done') }}
      </button>
    </div>

    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>

    <section v-for="l in lists" :key="l.key" :class="styles.group" :data-list="l.key">
      <h3 :class="styles.subheading">{{ l.title }}</h3>
      <p v-if="l.key === 'signIns'" :class="styles.note">{{ t('tokens.signIns.help') }}</p>
      <ul v-if="l.live.length" :class="styles.list">
        <PynTokenItem
          v-for="x in l.live"
          :key="x.id"
          :token="x"
          :busy="busy"
          @revoke="emit('revoke', $event)"
        />
      </ul>
      <p v-else :class="styles.empty">{{ l.empty }}</p>
      <PynFolded :count="l.ended.length">
        <ul :class="styles.list">
          <PynTokenItem v-for="x in l.ended" :key="x.id" :token="x" ended />
        </ul>
      </PynFolded>
    </section>
  </section>
</template>
