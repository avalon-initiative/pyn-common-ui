<script setup lang="ts">
import { computed } from 'vue'
import PynDialog from './PynDialog.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynIssueTemplateChooser.module.scss'
import { useT } from '../state/i18n.state'
import { isWebLink } from '../state/profile.state'
import type { IssueContactLink, IssueTemplate } from '../types/issue-form.types'

const props = withDefaults(
  defineProps<{
    open: boolean
    templates: readonly IssueTemplate[]
    /** Offers "Blank issue" after the templates. */
    blank?: boolean
    /** Places to go instead of opening an issue, listed last. */
    contactLinks?: readonly IssueContactLink[]
  }>(),
  { blank: true, contactLinks: () => [] },
)
const emit = defineEmits<{ choose: [template: IssueTemplate | null]; close: [] }>()
const { t } = useT()
const links = computed(() => props.contactLinks.filter((l) => isWebLink(l.url)))
</script>

<template>
  <PynDialog :open="open" :title="t('issueTemplateChooser.title')" size="lg" @close="emit('close')">
    <ul :class="styles.list">
      <li v-for="tpl in templates" :key="tpl.id" :class="styles.item">
        <button
          type="button"
          :class="styles.row"
          :data-template="tpl.id"
          @click="emit('choose', tpl)"
        >
          <span :class="styles.text">
            <span :class="styles.name">{{ tpl.name }}</span>
            <span v-if="tpl.description" :class="styles.description">{{ tpl.description }}</span>
          </span>
          <PynIcon name="arrow-right" :class="styles.arrow" />
        </button>
      </li>
      <li v-if="blank" :class="styles.item">
        <button type="button" :class="styles.row" data-blank @click="emit('choose', null)">
          <span :class="styles.text">
            <span :class="styles.name">{{ t('issueTemplateChooser.blank.name') }}</span>
            <span :class="styles.description">{{
              t('issueTemplateChooser.blank.description')
            }}</span>
          </span>
          <PynIcon name="arrow-right" :class="styles.arrow" />
        </button>
      </li>
      <li v-for="l in links" :key="`${l.name} ${l.url}`" :class="styles.item">
        <a
          :href="l.url"
          target="_blank"
          rel="noopener noreferrer"
          :class="styles.row"
          data-contact-link
        >
          <span :class="styles.text">
            <span :class="styles.name">{{ l.name }}</span>
            <span v-if="l.about" :class="styles.description">{{ l.about }}</span>
            <span :class="styles.hidden">{{ t('issueTemplateChooser.newTab') }}</span>
          </span>
          <PynIcon name="external-link" :class="styles.arrow" />
        </a>
      </li>
    </ul>
  </PynDialog>
</template>
