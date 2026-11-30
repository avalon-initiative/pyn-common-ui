<script setup lang="ts">
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynRepoAbout.module.scss'
import { linkLabel } from '../state/profile.state'
import { languageShares } from '../utils/languages'
import type { LanguageBytes, RepoLink } from '../types/repo.types'

const props = defineProps<{
  description?: string | null
  /** Shown as `<name>: <url>`; blank entries are skipped. */
  links?: RepoLink[]
  topics?: string[]
  /** Counts shown as stars, watching and forks; each is hidden unless given. */
  stars?: number
  watching?: number
  forks?: number
  /** Bytes per language; shown as a bar and a list of shares, hidden when omitted or empty. */
  languages?: LanguageBytes[]
  /** Shows the pencil beside the heading, which emits `edit`. */
  canEdit?: boolean
}>()
const emit = defineEmits<{ edit: [] }>()

const shares = computed(() => languageShares(props.languages ?? []))
const shownLinks = computed(() =>
  (props.links ?? []).filter((l) => l.name.trim() && /^https?:\/\//i.test(l.url.trim())),
)

const counts = computed(() =>
  [
    { icon: 'star', n: props.stars, unit: (n: number) => (n === 1 ? 'star' : 'stars') },
    { icon: 'eye', n: props.watching, unit: () => 'watching' },
    { icon: 'fork', n: props.forks, unit: (n: number) => (n === 1 ? 'fork' : 'forks') },
  ].filter((c): c is typeof c & { n: number } => c.n !== undefined),
)

// Safari does not focus a clicked button; the dialog returns focus to whatever had it.
function edit(e: MouseEvent) {
  ;(e.currentTarget as HTMLElement).focus()
  emit('edit')
}
</script>

<template>
  <section :class="styles.about" aria-label="About">
    <div :class="styles.head">
      <h2 :class="styles.title">About</h2>
      <button
        v-if="canEdit"
        type="button"
        :class="styles.edit"
        aria-label="Edit repository details"
        data-about-edit
        @click="edit"
      >
        <PynIcon name="edit" />
      </button>
    </div>
    <p v-if="description?.trim()" :class="styles.description">{{ description }}</p>
    <ul v-if="shownLinks.length" :class="styles.links" aria-label="Links">
      <li v-for="l in shownLinks" :key="l.url + l.name" :class="styles.link" data-about-link>
        <span :class="styles.linkName">{{ l.name.trim() }}: </span>
        <a :href="l.url.trim()" rel="noopener">{{ linkLabel(l.url.trim()) }}</a>
      </li>
    </ul>
    <ul v-if="topics?.length" :class="styles.topics" aria-label="Topics">
      <li v-for="t in topics" :key="t" :class="styles.topic">{{ t }}</li>
    </ul>
    <ul v-if="counts.length" :class="styles.counts" aria-label="Repository activity">
      <li v-for="c in counts" :key="c.icon" :class="styles.count">
        <PynIcon :name="c.icon" /><strong>{{ c.n }}</strong> {{ c.unit(c.n) }}
      </li>
    </ul>
    <div v-if="shares.length" :class="styles.languages" data-languages>
      <h3 :class="styles.subtitle">Languages</h3>
      <div :class="styles.bar" aria-hidden="true">
        <span
          v-for="l in shares"
          :key="l.name"
          :class="styles.segment"
          :style="{ flexGrow: l.bytes, backgroundColor: l.color }"
        />
      </div>
      <ul :class="styles.languageList" aria-label="Languages">
        <li v-for="l in shares" :key="l.name" :class="styles.language" data-language>
          <span :class="styles.dot" :style="{ backgroundColor: l.color }" aria-hidden="true" />
          <strong>{{ l.name }}</strong>
          <span :class="styles.percent">{{ l.percent < 0.1 ? '<0.1' : l.percent }}%</span>
        </li>
      </ul>
    </div>
  </section>
</template>
