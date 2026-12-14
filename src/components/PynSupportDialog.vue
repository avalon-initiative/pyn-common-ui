<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynDialog from './PynDialog.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynSupportDialog.module.scss'
import { hexColor, textOn } from '../utils/color'
import type { SupportOption } from '../types/footer.types'

const props = withDefaults(
  defineProps<{
    open: boolean
    title?: string
    intro?: string
    options: SupportOption[]
  }>(),
  { title: 'Support PYN', intro: '' },
)
const emit = defineEmits<{ close: [] }>()

const shown = computed(() =>
  props.options
    .filter((o) => /^https?:\/\//i.test(o.href))
    .map((o) => {
      const fill = hexColor(o.color)
      return {
        ...o,
        style: fill
          ? { background: fill, color: textOn(fill), borderColor: 'transparent' }
          : undefined,
      }
    }),
)
const size = computed(() => (shown.value.length > 2 ? 'lg' : shown.value.length > 1 ? 'md' : 'sm'))
</script>

<template>
  <PynDialog :open="open" :title="title" :size="size" @close="emit('close')">
    <p v-if="intro" :class="styles.intro">{{ intro }}</p>
    <ul :class="styles.options">
      <li v-for="o in shown" :key="o.href" :class="styles.option" data-support-option>
        <span v-if="o.qrSrc" :class="styles.qr">
          <img :src="o.qrSrc" :alt="o.qrAlt || `QR code for ${o.label}`" width="200" height="200" />
        </span>
        <a :class="styles.button" :href="o.href" :style="o.style" target="_blank" rel="noopener">
          <PynIcon v-if="o.icon" :name="o.icon" />{{ o.label }}
          <span :class="styles.newTab">(opens in a new tab)</span>
        </a>
      </li>
    </ul>
  </PynDialog>
</template>
