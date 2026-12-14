<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { useId } from 'vue'
import PynIcon from './PynIcon.vue'
import PynPrice from './PynPrice.vue'
import styles from '../styles/PynPlanCard.module.scss'
import type {
  PlanAction,
  PlanCardState,
  PlanPrice,
  PlanTag,
  PublicHeadingLevel,
} from '../types/public-page.types'

withDefaults(
  defineProps<{
    name: string
    headingLevel?: PublicHeadingLevel
    /** Who the plan is for, under the name. */
    audience?: string
    price?: PlanPrice | null
    state?: PlanCardState
    featured?: boolean
    tag?: PlanTag | null
    /** Offer details under the price, such as when an offer ends. */
    offer?: string
    action?: PlanAction | null
    /** Line above the features, such as "Everything in Plan A, plus". */
    lead?: string
    features?: string[]
    unavailableLabel?: string
    loadingLabel?: string
    regularLabel?: string
    offerLabel?: string
  }>(),
  {
    headingLevel: 3,
    state: 'ready',
    features: () => [],
    unavailableLabel: 'Price unavailable',
    loadingLabel: 'Loading plan',
    regularLabel: 'Regular price',
    offerLabel: 'Offer price',
  },
)
const emit = defineEmits<{ action: [] }>()
const id = useId()
</script>

<template>
  <div v-if="state === 'loading'" :class="[styles.card, styles.loading]" data-state="loading">
    <span :class="styles.hidden">{{ loadingLabel }}</span>
    <span :class="styles.bones" aria-hidden="true">
      <span :class="[styles.bone, styles.boneTitle]" />
      <span :class="styles.bone" />
      <span :class="[styles.bone, styles.bonePrice]" />
      <span :class="[styles.bone, styles.boneAction]" />
      <span :class="styles.bone" />
      <span :class="styles.bone" />
      <span :class="styles.bone" />
    </span>
  </div>
  <article
    v-else
    :class="[styles.card, featured && styles.featured]"
    :aria-labelledby="id"
    :data-state="state"
    :data-featured="featured || undefined"
  >
    <span
      v-if="tag && state === 'ready'"
      :class="[styles.tag, tag.tone === 'offer' ? styles.offerTag : styles.featuredTag]"
      >{{ tag.label }}</span
    >
    <component :is="`h${headingLevel}`" :id="id" :class="styles.name">{{ name }}</component>
    <p v-if="audience" :class="styles.audience">{{ audience }}</p>
    <PynPrice
      v-if="state === 'ready' && price"
      v-bind="price"
      :regular-label="regularLabel"
      :offer-label="offerLabel"
      :class="styles.price"
    />
    <p v-else :class="[styles.price, styles.unavailable]">{{ unavailableLabel }}</p>
    <p v-if="offer && state === 'ready'" :class="styles.offer">{{ offer }}</p>
    <slot name="cta">
      <template v-if="action">
        <button
          v-if="action.disabled"
          type="button"
          disabled
          :class="[styles.action, styles.secondary]"
        >
          {{ action.label }}
        </button>
        <a
          v-else-if="action.href"
          :href="action.href"
          :class="[styles.action, action.primary ? styles.primary : styles.secondary]"
          >{{ action.label }}</a
        >
        <button
          v-else
          type="button"
          :class="[styles.action, action.primary ? styles.primary : styles.secondary]"
          @click="emit('action')"
        >
          {{ action.label }}
        </button>
      </template>
    </slot>
    <div v-if="lead || features.length" :class="styles.features">
      <p v-if="lead" :class="styles.lead">{{ lead }}</p>
      <ul v-if="features.length" :class="styles.list">
        <li v-for="feature in features" :key="feature" :class="styles.feature">
          <PynIcon name="check" :class="styles.check" />
          <span>{{ feature }}</span>
        </li>
      </ul>
    </div>
  </article>
</template>
