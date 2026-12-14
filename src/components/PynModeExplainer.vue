<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynIcon from './PynIcon.vue'
import PynLockIcon from './PynLockIcon.vue'
import PynWindow from './PynWindow.vue'
import styles from '../styles/PynModeExplainer.module.scss'
import { highlightLines } from '../state/code.state'
import type { ModePath } from '../types/public-page.types'

const LABELS = { shared: 'Shared', exclusive: 'Exclusive' } as const
const ICONS = { shared: 'merge', exclusive: 'user' } as const

const props = withDefaults(
  defineProps<{
    /** Policy file text, highlighted as TOML. */
    policy: string
    paths: ModePath[]
    file?: string
    /** Title of the path list window and the list's accessible name. */
    pathsLabel?: string
  }>(),
  { file: '.pyn/pyn.toml', pathsLabel: 'Paths' },
)

const lines = computed(() => highlightLines(props.policy.replace(/\n$/, ''), 'toml'))
</script>

<template>
  <div :class="styles.explainer">
    <PynWindow :class="styles.window">
      <template #title
        ><code :class="styles.file">{{ file }}</code></template
      >
      <pre :class="styles.policy" :aria-label="file" tabindex="0"><code><template
        v-for="(html, i) in lines"
        :key="i"
      ><span v-html="html" /><template v-if="i < lines.length - 1">{{ '\n' }}</template></template></code></pre>
    </PynWindow>
    <PynWindow :heading="pathsLabel" :class="styles.window">
      <ul :class="styles.paths" :aria-label="pathsLabel">
        <li
          v-for="p in paths"
          :key="p.path"
          :class="styles.row"
          :data-mode="p.lockedBy ? 'locked' : p.mode"
        >
          <code :class="styles.path" :title="p.path">{{ p.path }}</code>
          <span :class="[styles.marker, styles[p.mode]]">
            <PynLockIcon v-if="p.lockedBy" :class="styles.icon" />
            <PynIcon v-else :name="ICONS[p.mode]" :class="styles.icon" />
            <span>{{ p.lockedBy ? `Locked by ${p.lockedBy}` : LABELS[p.mode] }}</span>
          </span>
        </li>
      </ul>
    </PynWindow>
  </div>
</template>
