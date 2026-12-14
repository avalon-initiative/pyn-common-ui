<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import PynAccessSessionStartForm from './PynAccessSessionStartForm.vue'
import PynDialog from './PynDialog.vue'
import type { AccessSessionStart } from '../types/access-session.types'

defineProps<{ open: boolean; user: string; busy?: boolean; error?: string }>()
const emit = defineEmits<{ submit: [AccessSessionStart]; close: [] }>()
</script>

<template>
  <PynDialog :open="open" :title="`Act as ${user}`" @close="emit('close')">
    <PynAccessSessionStartForm
      :user="user"
      :busy="busy"
      :error="error"
      hide-heading
      cancellable
      @submit="(r) => emit('submit', r)"
      @cancel="emit('close')"
    />
  </PynDialog>
</template>
