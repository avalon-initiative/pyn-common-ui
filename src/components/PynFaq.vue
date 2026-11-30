<script setup lang="ts">
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynFaq.module.scss'
import type { FaqItem } from '../types/public-page.types'

defineProps<{ items: FaqItem[] }>()
</script>

<template>
  <div :class="styles.faq">
    <details v-for="item in items" :key="item.id ?? item.question" :class="styles.item">
      <summary :class="styles.question">
        <span>{{ item.question }}</span>
        <PynIcon name="chevron" :class="styles.chevron" />
      </summary>
      <div :class="styles.answer">
        <slot name="answer" :item="item">
          <p>{{ item.answer }}</p>
        </slot>
      </div>
    </details>
  </div>
</template>
