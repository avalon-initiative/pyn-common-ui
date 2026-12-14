<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import styles from '../styles/PynAuthLayout.module.scss'
import {
  AUTH_LAYOUT_TEXTS,
  AUTH_PICTURES,
  formatVersion,
  pickPicture,
} from '../state/auth-layout.state'
import type { AuthLayoutLink, AuthLayoutTexts, AuthPicture } from '../types/auth-layout.types'

const props = withDefaults(
  defineProps<{
    /** The short line on the picture side; defaults to `texts.line`. */
    line?: string
    /** The host's own name: shown over the line and in the foot beside the credit. */
    name?: string
    /** Links in the foot, such as the documentation. */
    links?: AuthLayoutLink[]
    /** The server version, shown in the foot when given. */
    version?: string
    /** Pictures to choose from; one is picked each time the page opens. */
    pictures?: AuthPicture[]
    /** Fixes the choice by id; `none` shows the plain side. */
    picture?: string
    /** Replaces any of the English texts. */
    texts?: Partial<AuthLayoutTexts>
  }>(),
  { pictures: () => AUTH_PICTURES, links: () => [] },
)

const text = computed(() => ({ ...AUTH_LAYOUT_TEXTS, ...props.texts }))
const art = ref<HTMLElement | null>(null)
const chosen = ref<AuthPicture | null>(null)
const loaded = ref(false)
let pending: number | undefined
let token = 0

function later(fn: () => void) {
  const idle = (globalThis as { requestIdleCallback?: (f: () => void) => number })
    .requestIdleCallback
  pending = idle ? idle(fn) : (setTimeout(fn, 0) as unknown as number)
}

// Waits until the form can be used, then loads only the chosen picture.
async function show() {
  const mine = ++token
  loaded.value = false
  if (art.value) art.value.innerHTML = ''
  chosen.value = pickPicture(props.pictures, props.picture)
  const pic = chosen.value
  if (!pic) return
  await new Promise<void>((resolve) => later(resolve))
  try {
    const svg = await pic.load()
    if (mine !== token || !art.value) return
    art.value.innerHTML = svg
    loaded.value = true
  } catch {
    // the plain side stays
  }
}

onMounted(show)
watch(() => [props.picture, props.pictures], show)
onBeforeUnmount(() => {
  token++
  const cancel = (globalThis as { cancelIdleCallback?: (h: number) => void }).cancelIdleCallback
  if (pending === undefined) return
  if (cancel) cancel(pending)
  else clearTimeout(pending)
})
</script>

<template>
  <div :class="styles.layout" :data-picture="chosen?.id ?? 'none'">
    <div :class="styles.side">
      <div ref="art" :class="[styles.art, loaded && styles.loaded]" aria-hidden="true" />
      <div :class="styles.caption">
        <p v-if="name" :class="styles.name" data-name>{{ name }}</p>
        <p :class="styles.line" data-line>{{ line ?? text.line }}</p>
      </div>
    </div>
    <div :class="styles.panel">
      <div :class="styles.main"><slot /></div>
      <slot name="foot">
        <div :class="styles.foot" data-foot>
          <p :class="styles.brand">
            <span data-brand>{{ name ?? text.project }}</span>
            <span v-if="name" :class="styles.credit">{{ text.poweredBy }}</span>
          </p>
          <ul v-if="links.length" :class="styles.links" :aria-label="text.linksLabel">
            <li v-for="link in links" :key="link.href">
              <a :href="link.href" :class="styles.link">{{ link.label }}</a>
            </li>
          </ul>
          <p v-if="version" :class="styles.version" data-version>
            {{ formatVersion(text.version, version) }}
          </p>
        </div>
      </slot>
    </div>
  </div>
</template>
