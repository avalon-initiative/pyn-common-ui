<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import styles from '../styles/PynAuthLayout.module.scss'
import { AUTH_PICTURES, formatVersion, pickPicture } from '../state/auth-layout.state'
import { useT } from '../state/i18n.state'
import type {
  AuthLayoutLink,
  AuthLayoutTexts,
  AuthPicture,
  AuthPictureFile,
} from '../types/auth-layout.types'

const props = withDefaults(
  defineProps<{
    /** The short line on the picture side, in a card; defaults to `texts.line`, and an empty one shows no card. */
    line?: string
    /** The host's own name: shown over the line and in the foot beside the credit. */
    name?: string
    /** Links in the foot, such as the documentation. */
    links?: AuthLayoutLink[]
    /** The server version, shown in the foot when given. */
    version?: string
    /** Pictures to choose from, built-in (`load`) or added (`src`, `srcDark`); one is picked each time the page opens. */
    pictures?: AuthPicture[]
    /** Fixes the choice by id; `none` shows the plain side. */
    picture?: string
    /** Replaces any of the English texts. */
    texts?: Partial<AuthLayoutTexts>
  }>(),
  { pictures: () => AUTH_PICTURES, links: () => [] },
)

const slots = useSlots()
const { t } = useT()
const caption = computed(() => (props.line ?? props.texts?.line ?? t('authLayout.line')).trim())
const versionText = computed(() =>
  props.texts?.version
    ? formatVersion(props.texts.version, props.version ?? '')
    : t('authLayout.version', { version: props.version }),
)
const art = ref<HTMLElement | null>(null)
const chosen = ref<AuthPicture | null>(null)
const loaded = ref(false)
const file = ref<AuthPictureFile | null>(null)
const fileShown = ref(false)
const dark = ref(false)
const layout = ref<HTMLElement | null>(null)
const fileSrc = computed(() =>
  file.value ? (dark.value && file.value.srcDark) || file.value.src : '',
)
let pending: number | undefined
let token = 0

function later(fn: () => void) {
  const idle = (globalThis as { requestIdleCallback?: (f: () => void) => number })
    .requestIdleCallback
  pending = idle ? idle(fn) : (setTimeout(fn, 0) as unknown as number)
}

// The theme in use: the colour the page's own text token resolves to, else data-theme or the OS.
function syncDark() {
  const rgb = layout.value && getComputedStyle(layout.value).color.match(/\d+(\.\d+)?/g)
  if (rgb && rgb.length >= 3) {
    dark.value = Number(rgb[0]) + Number(rgb[1]) + Number(rgb[2]) > 382
    return
  }
  const theme = document.documentElement.dataset.theme
  dark.value = theme
    ? theme === 'dark'
    : !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches
}

let watcher: MutationObserver | undefined
let query: MediaQueryList | undefined

// Waits until the form can be used, then loads only the chosen picture.
async function show() {
  const mine = ++token
  loaded.value = false
  fileShown.value = false
  if (art.value) art.value.innerHTML = ''
  chosen.value = pickPicture(props.pictures, props.picture)
  const pic = chosen.value
  file.value = pic && 'src' in pic ? pic : null
  if (!pic) return
  await new Promise<void>((resolve) => later(resolve))
  if (mine !== token) return
  // An added picture is only ever an image element, so a file cannot run anything here.
  if ('src' in pic) {
    syncDark()
    fileShown.value = true
    return
  }
  await nextTick()
  try {
    const svg = await pic.load()
    if (mine !== token || !art.value) return
    art.value.innerHTML = svg
    loaded.value = true
  } catch {
    // the plain side stays
  }
}

onMounted(() => {
  syncDark()
  query = globalThis.matchMedia?.('(prefers-color-scheme: dark)')
  query?.addEventListener?.('change', syncDark)
  watcher = new MutationObserver(syncDark)
  watcher.observe(document.documentElement, { attributes: true })
  void show()
})
watch(() => [props.picture, props.pictures], show)
onBeforeUnmount(() => {
  token++
  watcher?.disconnect()
  query?.removeEventListener?.('change', syncDark)
  const cancel = (globalThis as { cancelIdleCallback?: (h: number) => void }).cancelIdleCallback
  if (pending === undefined) return
  if (cancel) cancel(pending)
  else clearTimeout(pending)
})
</script>

<template>
  <div ref="layout" :class="styles.layout" :data-picture="chosen?.id ?? 'none'">
    <div :class="styles.side">
      <div v-if="file" :class="[styles.art, loaded && styles.loaded]" aria-hidden="true">
        <img
          v-if="fileShown"
          :src="fileSrc"
          alt=""
          :class="styles.image"
          data-image
          @load="loaded = true"
          @error="((fileShown = false), (loaded = false))"
        />
      </div>
      <div v-else ref="art" :class="[styles.art, loaded && styles.loaded]" aria-hidden="true" />
      <div v-if="slots.caption || caption" :class="styles.caption" data-caption>
        <slot name="caption">
          <p v-if="name" :class="styles.name" data-name>{{ name }}</p>
          <p :class="styles.line" data-line>{{ caption }}</p>
        </slot>
      </div>
    </div>
    <div :class="styles.panel">
      <div :class="styles.main"><slot /></div>
      <slot name="foot">
        <div :class="styles.foot" data-foot>
          <p :class="styles.brand">
            <span data-brand>{{ name ?? texts?.project ?? t('authLayout.project') }}</span>
            <span v-if="name" :class="styles.credit">{{
              texts?.poweredBy ?? t('authLayout.poweredBy')
            }}</span>
          </p>
          <ul
            v-if="links.length"
            :class="styles.links"
            :aria-label="texts?.linksLabel ?? t('authLayout.linksLabel')"
          >
            <li v-for="link in links" :key="link.href">
              <a :href="link.href" :class="styles.link">{{ link.label }}</a>
            </li>
          </ul>
          <p v-if="version" :class="styles.version" data-version>
            {{ versionText }}
          </p>
        </div>
      </slot>
    </div>
  </div>
</template>
