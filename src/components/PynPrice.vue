<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import styles from '../styles/PynPrice.module.scss'

withDefaults(
  defineProps<{
    amount: string
    unit?: string
    /** Struck-through regular price; the amount then reads as the offer price. */
    regular?: string
    note?: string
    regularLabel?: string
    offerLabel?: string
  }>(),
  { regularLabel: 'Regular price', offerLabel: 'Offer price' },
)
</script>

<template>
  <div :class="styles.price">
    <p :class="styles.line">
      <s v-if="regular" :class="styles.regular"
        ><span :class="styles.hidden">{{ `${regularLabel} ` }}</span
        >{{ regular }}</s
      >
      <span :class="styles.amount"
        ><span v-if="regular" :class="styles.hidden">{{ `${offerLabel} ` }}</span
        >{{ amount }}</span
      >
      <span v-if="unit" :class="styles.unit">{{ unit }}</span>
    </p>
    <p v-if="note" :class="styles.note">{{ note }}</p>
  </div>
</template>
