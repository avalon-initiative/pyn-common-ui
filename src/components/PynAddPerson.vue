<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, reactive, ref, watch } from 'vue'
import styles from '../styles/PynAddPerson.module.scss'
import type { NewUser } from '../types/repo.types'

const props = defineProps<{
  roles: string[]
  busy?: boolean
  /** Disables every control that writes; reading stays visible. */
  readonly?: boolean
  error?: string
  /** Adds a Cancel button with this label, emitting `cancel`. */
  cancelLabel?: string
  /** A submitted name the app found no account for. */
  unknownName?: string
  /** The viewer may create that account, so the form asks for its first password. */
  canCreate?: boolean
  /** Offers `invite` when the account cannot be created here. */
  canInvite?: boolean
}>()
const emit = defineEmits<{ addUser: [NewUser]; cancel: []; invite: [] }>()

const form = reactive<NewUser>({
  username: '',
  password: '',
  role: props.roles[0] ?? 'reader',
})

const unknown = computed(() =>
  props.unknownName && props.unknownName === form.username.trim() ? props.unknownName : '',
)
const creating = computed(() => !!unknown.value && !!props.canCreate)
const blocked = computed(() => !!unknown.value && !props.canCreate)

const passwordField = ref<HTMLInputElement>()
watch(creating, async (on) => {
  if (!on) return
  await nextTick()
  passwordField.value?.focus()
})

function add() {
  if (props.readonly || blocked.value) return
  const password = creating.value ? form.password : ''
  emit('addUser', { username: form.username.trim(), password, role: form.role })
}
</script>

<template>
  <form :class="styles.form" @submit.prevent="add">
    <h3 :class="styles.subheading">Add a Person</h3>
    <label :class="styles.field"
      >User name
      <input
        v-model="form.username"
        :class="styles.input"
        :disabled="readonly"
        required
        autocapitalize="none"
      />
    </label>
    <div aria-live="polite">
      <p v-if="creating" :class="styles.note">
        No account named {{ unknown }} yet. Set a first password to create it.
      </p>
      <p v-else-if="blocked" :class="styles.note">
        No account named {{ unknown }}: send an invitation instead.
      </p>
    </div>
    <label v-if="creating" :class="styles.field"
      >Initial password (10 characters or more)
      <input
        ref="passwordField"
        v-model="form.password"
        :class="styles.input"
        type="password"
        minlength="10"
        :disabled="readonly"
        required
        autocomplete="new-password"
      />
    </label>
    <div v-if="blocked && canInvite" :class="styles.actions">
      <button type="button" :class="styles.cancel" @click="emit('invite')">New invitation</button>
    </div>
    <label :class="styles.field"
      >Role
      <select v-model="form.role" :class="styles.input" :disabled="readonly">
        <option v-for="r in roles" :key="r" :value="r">{{ r }}</option>
      </select>
    </label>
    <p v-if="error" :class="styles.error" role="alert">{{ error }}</p>
    <div :class="styles.actions">
      <button type="submit" :class="styles.primary" :disabled="busy || readonly || blocked">
        Add
      </button>
      <button v-if="cancelLabel" type="button" :class="styles.cancel" @click="emit('cancel')">
        {{ cancelLabel }}
      </button>
    </div>
  </form>
</template>
