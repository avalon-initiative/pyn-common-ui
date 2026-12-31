<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import PynAvatar from './PynAvatar.vue'
import PynDrawer from './PynDrawer.vue'
import PynGlobalSearch from './PynGlobalSearch.vue'
import type { SearchResult } from '../types/search.types'
import PynIcon from './PynIcon.vue'
import PynLogo from './PynLogo.vue'
import PynMenu from './PynMenu.vue'
import PynNotificationsBell from './PynNotificationsBell.vue'
import styles from '../styles/PynTopBar.module.scss'
import { useT } from '../state/i18n.state'
import { matchRepos } from '../state/shell.state'
import { initials } from '../state/profile.state'
import { themeChoices } from '../state/theme.state'
import {
  MAIN_ID,
  countText,
  defaultHrefs,
  locksText,
  ownerHref,
  ownerItems,
  withoutNamed,
} from '../state/top-bar.state'
import type { ThemeChoice } from '../state/theme.state'
import type { MenuItem } from '../types/shell.types'
import type { BellEntry, OwnerOption, TopBarHrefs, TopBarLink } from '../types/top-bar.types'

const props = withDefaults(
  defineProps<{
    user?: string
    /** Shown beside the account name and used for the avatar initials. */
    displayName?: string | null
    avatarUrl?: string | null
    /** Repository slugs offered while typing; Enter on a match emits `open`. */
    repos?: string[]
    /** Grouped dropdown under the search field; the app loads them on `input`. */
    searchResults?: SearchResult[]
    /** The results are being fetched; "No results" waits until it is off. */
    searchBusy?: boolean
    theme: ThemeChoice
    /** Public variant: brand, search, theme and a sign-in link. */
    signedOut?: boolean
    signInHref?: string
    /** With `signedOut`, adds a Sign up button beside Sign in and to the drawer. */
    signUpHref?: string
    admin?: boolean
    /** For an access session: leaves out what the server refuses (settings, administration, create, people, watching). */
    hideSettings?: boolean
    extraAccount?: MenuItem[]
    /** Items of the Create menu behind the +, at every width; an item with `href` links, any other emits `create` with its id. Defaults to New repository and New organization. */
    createItems?: MenuItem[]
    /** Extra drawer destinations after Explore (and People, Organizations); signed out, also inline in the wide bar. */
    extraLinks?: TopBarLink[]
    /** The person's account and organizations, listed in the owner switcher. */
    owners?: OwnerOption[]
    /** Owner named in the bar and linked to its page; defaults to `user`. */
    currentOwner?: string
    /** Repository name shown after the owner as `owner / repo`, on repository pages. */
    repo?: string
    /** Locks the person holds; the pill is hidden at zero. */
    locksHeld?: number
    /** True when one of those locks expires within the hour. */
    locksExpiring?: boolean
    /** Pending invitations and notices; the bell stays and opens a placeholder panel, its count hides at zero. */
    notifications?: number
    /** Notices and invitations listed in the bell panel; their number replaces `notifications`. */
    notificationEntries?: BellEntry[]
    /** Reference time for the entries' relative times; defaults to the current time. */
    now?: Date
    /** Overrides for the link destinations. */
    hrefs?: Partial<TopBarHrefs>
    /** Set false to leave the search box off (signed-out pages without public browsing). */
    showSearch?: boolean
    /** Id of the main content the skip link jumps to. */
    mainId?: string
    /** The host shows the navigation (`PynShell`'s drawer): the menu button is for narrow screens only and emits `menu`. */
    externalMenu?: boolean
    /** With `externalMenu`, whether that navigation is open. */
    menuOpen?: boolean
  }>(),
  { showSearch: true, mainId: MAIN_ID },
)
const emit = defineEmits<{
  open: [slug: string]
  input: [text: string]
  search: [text: string]
  selectResult: [result: SearchResult]
  theme: [ThemeChoice]
  signOut: []
  account: [id: string]
  create: [id: string]
  shortcuts: []
  menu: []
  dismissNotification: [id: string]
  acceptNotification: [id: string]
  declineNotification: [id: string]
}>()

const { t } = useT()
const links = computed(() => ({ ...defaultHrefs(props.user), ...props.hrefs }))
const owner = computed(() => props.currentOwner ?? props.user ?? '')
const ownerLink = computed(() =>
  ownerHref(owner.value, props.owners ?? [], props.user, links.value.profile),
)
const locks = computed(() => countText(props.locksHeld))

// Narrow bars drop the locks pill, so the drawer entry and the menu button carry its state.
const expiring = computed(() => !!locks.value && !!props.locksExpiring)
const drawerLocks = computed(() => {
  if (!locks.value) return 'Your locks'
  return `Your locks (${locks.value}${expiring.value ? ', one expires soon' : ''})`
})

const themeItems = computed<MenuItem[]>(() =>
  themeChoices.map((c) => ({
    id: `theme:${c.id}`,
    label: `${c.label} theme`,
    checked: props.theme === c.id,
  })),
)
const create = computed<MenuItem[]>(
  () =>
    props.createItems ?? [
      { id: 'new-repo', label: 'New repository', href: links.value.newRepo },
      { id: 'new-org', label: 'New organization', href: links.value.newOrg },
    ],
)
const switcher = computed(() => ownerItems(props.owners ?? [], owner.value))
const directory = computed<MenuItem[]>(() => [
  { id: 'people', label: 'People', href: links.value.people },
  { id: 'orgs', label: 'Organizations', href: links.value.orgs },
])
const exploreItem = computed<MenuItem>(() => ({
  id: 'explore',
  label: 'Explore',
  href: links.value.explore,
}))
const named = computed<MenuItem[]>(() => [
  { id: 'profile', label: 'Profile', href: links.value.profile },
  { id: 'repositories', label: 'Repositories', href: links.value.repositories },
  { id: 'stars', label: 'Your stars', href: links.value.stars },
  { id: 'watching', label: 'Watching', href: links.value.watching },
  { id: 'settings', label: 'Settings', href: links.value.settings },
])
const account = computed<MenuItem[]>(() => [
  ...named.value.slice(0, props.hideSettings ? 3 : 4),
  ...(props.hideSettings
    ? []
    : [
        { id: 'organizations', label: 'Organizations', href: links.value.orgs },
        { id: 'people', label: 'People', href: links.value.people },
      ]),
  { id: 'sep-settings', label: '', separator: true },
  ...(props.hideSettings ? [] : [named.value[4]!]),
  ...(props.admin && !props.hideSettings
    ? [{ id: 'admin', label: 'Server administration', href: links.value.admin }]
    : []),
  ...withoutNamed(props.extraAccount ?? [], [...directory.value, ...named.value]),
  { id: 'shortcuts', label: 'Keyboard shortcuts' },
  { id: 'sep-theme', label: '', separator: true },
  ...themeItems.value,
  { id: 'sep-out', label: '', separator: true },
  { id: 'sign-out', label: 'Sign out' },
])
const signedOutLinks = computed(() =>
  props.signedOut ? withoutNamed(props.extraLinks ?? [], [exploreItem.value]) : [],
)
const drawerItems = computed<MenuItem[]>(() => {
  const items: MenuItem[] = [
    { id: 'home', label: props.signedOut ? 'Home' : 'Dashboard', href: links.value.home },
  ]
  if (props.signedOut) {
    return [
      ...items,
      exploreItem.value,
      ...signedOutLinks.value,
      { id: 'sign-in', label: 'Sign in', href: props.signInHref ?? '/_/sign-in' },
      ...(props.signUpHref ? [{ id: 'sign-up', label: 'Sign up', href: props.signUpHref }] : []),
      { id: 'sep', label: '', separator: true },
      ...themeItems.value,
    ]
  }
  return [
    ...items,
    { id: 'repositories', label: 'Repositories', href: links.value.repositories },
    { id: 'locks', label: drawerLocks.value, href: links.value.locks },
    { id: 'sep-browse', label: '', separator: true },
    exploreItem.value,
    ...(props.hideSettings ? [] : directory.value),
    ...withoutNamed(props.extraLinks ?? [], [...directory.value, exploreItem.value]),
    ...(props.owners?.length
      ? [{ id: 'sep-owners', label: '', separator: true }, ...switcher.value]
      : []),
  ]
})

const drawer = ref(false)
function drawerClick(e: MouseEvent) {
  if ((e.target as HTMLElement).closest('a')) drawer.value = false
}
// The app's reaction (often a dialog) must come after the drawer has closed and given focus back.
async function drawerPick(id: string) {
  drawer.value = false
  await nextTick()
  await nextTick()
  pick(id)
}

function pick(id: string) {
  if (id === 'sign-out') emit('signOut')
  else if (id === 'shortcuts') emit('shortcuts')
  else if (id.startsWith('theme:')) emit('theme', id.slice(6) as ThemeChoice)
  else if (props.extraAccount?.some((i) => i.id === id)) emit('account', id)
}

function submit(text: string) {
  const hit = props.repos ? matchRepos(props.repos, text) : []
  const exact = props.repos?.find((r) => r === text)
  if (exact ?? hit[0]) emit('open', (exact ?? hit[0])!)
  else emit('search', text)
}

const searching = ref(false)
const box = ref<InstanceType<typeof PynGlobalSearch> | null>(null)
const searchButton = ref<HTMLButtonElement | null>(null)
async function startSearch() {
  searching.value = true
  await nextTick()
  box.value?.focus()
}
function closeSearch() {
  searching.value = false
  searchButton.value?.focus()
}
function leaveSearch(e: FocusEvent) {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) searching.value = false
}

function slash(e: KeyboardEvent) {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !props.showSearch) return
  const at = e.target as HTMLElement | null
  if (at?.closest('input, textarea, select, [contenteditable]')) return
  e.preventDefault()
  void startSearch()
}
onMounted(() => document.addEventListener('keydown', slash))
onBeforeUnmount(() => document.removeEventListener('keydown', slash))
</script>

<template>
  <div :class="styles.bar">
    <a :href="`#${mainId}`" :class="styles.skip" data-skip>Skip to content</a>
    <button
      type="button"
      :class="[styles.iconButton, styles.menuButton, externalMenu && styles.narrowOnly]"
      :aria-label="expiring ? 'Open navigation, a lock expires soon' : 'Open navigation'"
      aria-haspopup="dialog"
      :aria-expanded="externalMenu ? !!menuOpen : drawer"
      data-menu-button
      @click="externalMenu ? emit('menu') : (drawer = true)"
    >
      <PynIcon name="menu" />
      <span v-if="expiring" :class="styles.dot" aria-hidden="true" data-lock-dot />
    </button>
    <a
      :href="links.home"
      :class="[styles.brand, repo && styles.compactBrand]"
      :aria-label="$slots.brand ? undefined : 'PYN home'"
      data-brand
    >
      <slot name="brand">
        <PynLogo compact decorative size="2rem" />
        <span :class="styles.wordmark" data-wordmark>PYN</span>
      </slot>
    </a>
    <div v-if="!signedOut && owner" :class="[styles.crumb, !repo && styles.wideOnly]">
      <a :href="ownerLink" :class="styles.owner" :title="owner" data-owner>
        <span :class="styles.crumbText">{{ owner }}</span>
      </a>
      <PynMenu
        :label="`Switch owner, ${owner}`"
        :items="switcher"
        :class="[styles.switcher, styles.wideOnly]"
        align="start"
        data-switcher
      >
        <PynIcon name="chevron" :class="styles.chevron" />
      </PynMenu>
      <template v-if="repo">
        <span :class="styles.slash" aria-hidden="true">/</span>
        <a
          :href="`/${owner}/${repo}`"
          :class="styles.repoName"
          :title="repo"
          aria-current="page"
          data-repo
        >
          <span :class="styles.crumbText">{{ repo }}</span>
        </a>
      </template>
    </div>
    <div
      v-if="showSearch"
      :class="[styles.searchWrap, searching && styles.searching]"
      @focusout="leaveSearch"
    >
      <PynGlobalSearch
        ref="box"
        :options="repos"
        :results="searchResults"
        :busy="searchBusy"
        @input="emit('input', $event)"
        @search="submit"
        @select="emit('selectResult', $event)"
        @keydown.esc="closeSearch"
      />
    </div>
    <button
      v-if="showSearch"
      ref="searchButton"
      type="button"
      :class="[styles.iconButton, styles.searchButton]"
      aria-label="Search"
      :aria-expanded="searching"
      @click="startSearch"
    >
      <PynIcon name="search" />
    </button>
    <span v-if="!showSearch" :class="styles.spacer" />
    <a
      v-for="link in signedOutLinks"
      :key="link.id"
      :href="link.href"
      :class="[styles.exploreLink, styles.roomyOnly]"
      data-extra-link
      >{{ link.label }}</a
    >
    <a :href="links.explore" :class="[styles.exploreLink, styles.roomyOnly]" data-explore
      >Explore</a
    >
    <template v-if="signedOut">
      <PynMenu label="Theme" :items="themeItems" :class="styles.wideOnly" @select="pick"
        >Theme<PynIcon name="chevron" :class="styles.chevron"
      /></PynMenu>
      <a
        :href="signInHref ?? '/_/sign-in'"
        :class="signUpHref ? styles.exploreLink : styles.signIn"
        data-sign-in
        >Sign in</a
      >
      <a v-if="signUpHref" :href="signUpHref" :class="[styles.signIn, styles.wideOnly]" data-sign-up
        >Sign up</a
      >
    </template>
    <template v-else>
      <PynMenu
        v-if="!hideSettings && create.length"
        label="Create"
        :items="create"
        data-create
        @select="emit('create', $event)"
      >
        <PynIcon name="plus" /><PynIcon name="chevron" :class="styles.chevron" />
      </PynMenu>
      <a
        v-if="locks"
        :href="links.locks"
        :class="[styles.pill, styles.wideOnly]"
        :data-expiring="locksExpiring || undefined"
        data-locks
      >
        <PynIcon name="lock" />
        <span aria-hidden="true">{{ locks }}</span>
        <span :class="styles.hidden">{{ locksText(locksHeld ?? 0, locksExpiring) }}</span>
      </a>
      <PynNotificationsBell
        :count="notifications"
        :entries="notificationEntries"
        :now="now"
        :href="hideSettings ? undefined : links.notifications"
        @dismiss="emit('dismissNotification', $event)"
        @accept="emit('acceptNotification', $event)"
        @decline="emit('declineNotification', $event)"
      />
      <PynMenu
        :label="`Account menu for ${initials(displayName || user || '')}`"
        :items="account"
        @select="pick"
      >
        <template #header>
          <p :class="styles.who">
            Signed in as
            <strong v-if="displayName">{{ displayName }} ({{ user }})</strong>
            <strong v-else>{{ user }}</strong>
          </p>
        </template>
        <PynAvatar
          v-if="displayName || avatarUrl"
          :username="user ?? ''"
          :name="displayName"
          :src="avatarUrl"
        />
        <span v-else :class="styles.avatar" data-initials>{{ initials(user ?? '') }}</span>
      </PynMenu>
    </template>
    <PynDrawer :open="drawer" title="PYN" side="start" width="20rem" @close="drawer = false">
      <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- delegated: closes the drawer after a link inside is activated -->
      <nav :class="styles.drawerNav" aria-label="Main" @click="drawerClick">
        <template v-for="item in drawerItems" :key="item.id">
          <hr v-if="item.separator" :class="styles.drawerRule" />
          <p v-else-if="item.heading" :class="styles.drawerHeading">{{ item.label }}</p>
          <p v-else-if="item.note" :class="styles.drawerNote" data-note>{{ item.label }}</p>
          <a v-else-if="item.href" :href="item.href" :class="styles.drawerItem">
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
          </a>
          <button v-else type="button" :class="styles.drawerItem" @click.stop="drawerPick(item.id)">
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
          </button>
        </template>
      </nav>
      <!-- eslint-disable-next-line vuejs-accessibility/click-events-have-key-events, vuejs-accessibility/no-static-element-interactions -- delegated: closes the drawer after a link inside is activated -->
      <div v-if="$slots.drawer" :class="styles.drawerExtra" @click="drawerClick">
        <slot name="drawer" />
      </div>
      <template v-if="!signedOut" #footer>
        <button type="button" :class="styles.drawerFootnote" @click="drawerPick('shortcuts')">
          {{ t('topBar.shortcuts') }}
        </button>
      </template>
    </PynDrawer>
  </div>
</template>
