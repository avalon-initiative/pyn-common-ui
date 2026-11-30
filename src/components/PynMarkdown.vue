<script setup lang="ts">
import { computed } from 'vue'
import styles from '../styles/PynMarkdown.module.scss'
import { renderMarkdown } from '../state/markdown.state'

const props = defineProps<{
  source: string
  /** With `name`, the repository relative links and images resolve in; without, they stay unresolved. */
  owner?: string
  name?: string
  /** Folder of the document, for resolving relative links and images. */
  dir?: string
  /** Branch the links and images keep; omitted is the default branch. */
  branch?: string
}>()

const html = computed(() =>
  renderMarkdown(
    props.source,
    props.owner && props.name ? { owner: props.owner, name: props.name } : null,
    props.dir ?? '',
    props.branch,
  ),
)
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- sanitised by DOMPurify in renderMarkdown -->
  <div data-markdown :class="styles.markdown" v-html="html" />
</template>
