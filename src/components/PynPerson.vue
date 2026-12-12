<script setup lang="ts">
import { computed, inject, onMounted, ref } from 'vue'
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
  }>(),
  { avatar: true, size: 'sm', current: undefined, href: undefined },
)

const label = computed(() => personLabel(props.name, props.current, props.identity))
const build = inject(personHrefKey, undefined)
const target = computed(() => personHref(label.value, props.current, props.href, build))

// A link inside a link is invalid, so a name already within one stays text.
const root = ref<HTMLElement>()
const nested = ref(false)
onMounted(() => {
  nested.value = !!root.value?.parentElement?.closest('a')
})
const link = computed(() => (nested.value ? undefined : target.value))
</script>

<template>
  <a v-if="link" ref="root" :href="link" :class="styles.link" data-person-link>
    <PynPersonBody
      :name="name"
      :current="current"
      :identity="identity"
      :avatar="avatar"
      :size="size"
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
