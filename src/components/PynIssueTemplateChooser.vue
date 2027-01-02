<script setup lang="ts">
import PynDialog from './PynDialog.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynIssueTemplateChooser.module.scss'
import { useT } from '../state/i18n.state'
import type { IssueTemplate } from '../types/issue-form.types'

withDefaults(
  defineProps<{
    open: boolean
    templates: readonly IssueTemplate[]
    /** Offers "Blank issue" after the templates. */
    blank?: boolean
  }>(),
  { blank: true },
)
const emit = defineEmits<{ choose: [template: IssueTemplate | null]; close: [] }>()
const { t } = useT()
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
    </ul>
  </PynDialog>
</template>
