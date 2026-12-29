<script setup lang="ts">
import { computed } from 'vue'
import { splitRefs, useRefHref } from '../state/refs.state'

const props = defineProps<{
  /** Plain text; `!12` and `#12` become links when the app provides `refHrefKey`. */
  text: string
  /** With `name`, the repository unqualified references belong to. */
  owner?: string
  name?: string
}>()

const build = useRefHref()
const parts = computed(() =>
  splitRefs(
    props.text,
    build,
    props.owner && props.name ? { owner: props.owner, name: props.name } : null,
  ),
)
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <a v-if="part.href" :href="part.href" data-ref>{{ part.text }}</a>
    <template v-else>{{ part.text }}</template>
  </template>
</template>
