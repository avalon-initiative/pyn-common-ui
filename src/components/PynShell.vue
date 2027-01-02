<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref } from 'vue'
import PynDrawer from './PynDrawer.vue'
import PynBreadcrumbs from './PynBreadcrumbs.vue'
import PynPage from './PynPage.vue'
import styles from '../styles/PynShell.module.scss'
import { useT } from '../state/i18n.state'
import { MAIN_ID } from '../state/top-bar.state'
import { SHELL_DRAWER, SHELL_DRAWER_CLOSE } from '../state/shell.state'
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
    /** With a `rail` slot, hides the `sidebar` slot; without one, the slot gets it to show icons. */
    collapsed?: boolean
    /** Shows the `rail` slot only when collapsed, for a page whose sidebar holds the same destinations. */
    railWhenCollapsed?: boolean
  }>(),
  { mainId: MAIN_ID },
)

const { t } = useT()
const navOpen = ref(false)
const drawerExtra = ref<HTMLElement | null>(null)
provide(SHELL_DRAWER, drawerExtra)
const openNav = () => (navOpen.value = true)
const closeNav = () => (navOpen.value = false)
provide(SHELL_DRAWER_CLOSE, closeNav)
function onNavClick(e: MouseEvent) {
  if ((e.target as HTMLElement).closest('a')) closeNav()
}

// The drawer is the narrow layout's; widening the window closes it.
let wideScreen: MediaQueryList | undefined
const onWiden = (e: MediaQueryListEvent) => {
  if (e.matches) closeNav()
}
onMounted(() => {
  wideScreen = window.matchMedia?.('(min-width: 40.0625rem)')
  wideScreen?.addEventListener('change', onWiden)
})
onBeforeUnmount(() => wideScreen?.removeEventListener('change', onWiden))
</script>

<template>
  <div
    :class="[
      styles.shell,
      $slots.rail || $slots.sidebar ? styles.withNav : !$slots.side && styles.noSide,
    ]"
  >
    <header :class="styles.top">
      <slot name="top" :open-nav="openNav" :nav-open="navOpen" />
    </header>
    <div v-if="$slots.banner" :class="styles.banner"><slot name="banner" /></div>
    <div v-if="$slots.rail || $slots.sidebar" :class="styles.navArea" data-nav>
      <div :class="styles.navColumns">
        <slot
          v-if="!railWhenCollapsed || collapsed"
          name="rail"
          :collapsed="!!collapsed"
          :drawer="false"
        />
        <div v-if="$slots.sidebar && (!collapsed || !$slots.rail)" :class="styles.navSidebar">
          <slot name="sidebar" :drawer="false" :collapsed="!!collapsed" />
        </div>
      </div>
    </div>
    <aside v-else-if="$slots.side" :class="styles.side">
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
    <PynDrawer
      v-if="$slots.rail || $slots.sidebar"
      :open="navOpen"
      :title="t('nav.navigation')"
      side="start"
      width="18.5rem"
      flush
      @close="closeNav"
    >
      <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- delegated: closes the drawer after a link inside is activated -->
      <div :class="styles.drawerColumns" @click="onNavClick">
        <slot v-if="!railWhenCollapsed" name="rail" :collapsed="false" :drawer="true" />
        <div :class="styles.navSidebar">
          <slot name="sidebar" :drawer="true" :collapsed="false" />
          <div ref="drawerExtra" data-drawer-extra />
        </div>
      </div>
    </PynDrawer>
  </div>
</template>
