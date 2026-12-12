<script setup lang="ts">
import { computed, getCurrentInstance, inject, onMounted, onUpdated, ref } from 'vue'
import PynPersonBody from './PynPersonBody.vue'
import styles from '../styles/PynPerson.module.scss'
import { personHref, personHrefKey, personLabel } from '../state/person.state'
import type { AvatarSize, PublicIdentity } from '../types/profile.types'

const props = withDefaults(
  defineProps<{
    /** The account name as written on the record. */
    name: string
    /** The account's current name, when it differs from `name` the written one is shown too; null means the account is gone, so no link. */
    current?: string | null
    identity?: PublicIdentity | null
    /** Show the avatar when an identity is given. */
    avatar?: boolean
    size?: AvatarSize
    /** The profile link, overriding the provided builder; null leaves the name plain. */
    href?: string | null
    /** The name is known to be a current account (a member, a lock holder), so it links without an identity. */
    account?: boolean
  }>(),
  { avatar: true, size: 'sm', current: undefined, href: undefined, account: false },
)

const label = computed(() => personLabel(props.name, props.current, props.identity))
const build = inject(personHrefKey, undefined)
const target = computed(() =>
  personHref(
    label.value,
    { current: props.current, href: props.href, identity: props.identity, account: props.account },
    build,
  ),
)

// A link or button around the name makes a link of its own invalid, so the name stays text there.
const instance = getCurrentInstance()
const nested = ref(false)
function check() {
  const el = instance?.proxy?.$el as Node | null | undefined
  nested.value = !!el?.parentElement?.closest('a, button')
}
onMounted(check)
onUpdated(check)
const link = computed(() => (nested.value ? undefined : target.value))
</script>

<template>
  <a v-if="link" :href="link" :class="styles.link" data-person-link>
    <PynPersonBody
      :name="name"
      :current="current"
      :identity="identity"
      :avatar="avatar"
      :size="size"
      decorative
    />
  </a>
  <PynPersonBody
    v-else
    :name="name"
    :current="current"
    :identity="identity"
    :avatar="avatar"
    :size="size"
  />
</template>
