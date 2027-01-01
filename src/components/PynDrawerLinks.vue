<script setup lang="ts">
import PynAvatar from './PynAvatar.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynTopBar.module.scss'
import type { MenuItem } from '../types/shell.types'

defineProps<{ items: MenuItem[]; label: string }>()
const emit = defineEmits<{ pick: [id: string] }>()
</script>

<template>
  <nav v-if="items.length" :class="styles.drawerNav" :aria-label="label">
    <template v-for="item in items" :key="item.id">
      <hr v-if="item.separator" :class="styles.drawerRule" />
      <p v-else-if="item.heading" :class="styles.drawerHeading">{{ item.label }}</p>
      <p v-else-if="item.note" :class="styles.drawerNote" data-note>{{ item.label }}</p>
      <component
        :is="item.href ? 'a' : 'button'"
        v-else
        :href="item.href"
        :type="item.href ? undefined : 'button'"
        :class="styles.drawerItem"
        @click="!item.href && ($event.stopPropagation(), emit('pick', item.id))"
      >
        <span
          v-if="item.avatar || item.icon || item.checked !== undefined"
          :class="styles.drawerCheck"
          ><PynAvatar
            v-if="item.avatar"
            :username="item.avatar.name"
            :src="item.avatar.src"
            size="xs"
          /><PynIcon v-else-if="item.icon" :name="item.icon" /><template v-else>{{
            item.checked ? '✓' : ''
          }}</template></span
        >{{ item.label }}
      </component>
    </template>
  </nav>
</template>
