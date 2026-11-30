<script setup lang="ts">
import PynBreadcrumbs from './PynBreadcrumbs.vue'
import PynPage from './PynPage.vue'
import styles from '../styles/PynShell.module.scss'
import { MAIN_ID } from '../state/top-bar.state'
import type { Crumb } from '../types/tree.types'

withDefaults(
  defineProps<{
    /** Deprecated and ignored: the side navigation now shows only when the `side` slot is given. */
    bare?: boolean
    /** Path to the open page, shown above the content; the last item is the current page. */
    breadcrumbs?: Crumb[]
    /** Id of the main content; the top bar's skip link targets it. */
    mainId?: string
    /** Lets the content use the full width instead of the centered page column. */
    wide?: boolean
    /** Drops the page column and padding, for full-bleed public page sections. */
    flush?: boolean
  }>(),
  { mainId: MAIN_ID },
)
</script>

<template>
  <div :class="[styles.shell, !$slots.side && styles.noSide]">
    <header :class="styles.top">
      <slot name="top" />
    </header>
    <div v-if="$slots.banner" :class="styles.banner"><slot name="banner" /></div>
    <aside v-if="$slots.side" :class="styles.side">
      <slot name="side" />
    </aside>
    <main :id="mainId" tabindex="-1" :class="[styles.main, flush && styles.flush]">
      <slot v-if="flush" />
      <template v-else>
        <div v-if="breadcrumbs && breadcrumbs.length > 1" :class="styles.crumbs">
          <PynPage :wide="wide"><PynBreadcrumbs :items="breadcrumbs" /></PynPage>
        </div>
        <PynPage :wide="wide" :class="styles.content"><slot /></PynPage>
      </template>
    </main>
    <div v-if="$slots.footer" :class="styles.footer"><slot name="footer" /></div>
  </div>
</template>
