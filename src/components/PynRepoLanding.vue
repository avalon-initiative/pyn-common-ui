<script setup lang="ts">
/* eslint-disable pyn-texts/no-raw-text */
import { computed } from 'vue'
import PynBranchBar from './PynBranchBar.vue'
import PynBreadcrumb from './PynBreadcrumb.vue'
import PynCloneMenu from './PynCloneMenu.vue'
import PynContributors from './PynContributors.vue'
import PynLoading from './PynLoading.vue'
import PynLockedFiles from './PynLockedFiles.vue'
import PynPageColumns from './PynPageColumns.vue'
import PynQuickSetup from './PynQuickSetup.vue'
import PynReadme from './PynReadme.vue'
import PynRepoAbout from './PynRepoAbout.vue'
import PynRepoAboutDialog from './PynRepoAboutDialog.vue'
import PynRepoLanguages from './PynRepoLanguages.vue'
import PynTree from './PynTree.vue'
import PynViewError from './PynViewError.vue'
import styles from '../styles/PynRepoLanding.module.scss'
import { breadcrumbs, treePath } from '../state/tree.state'
import type { BranchSummary } from '../types/branch.types'
import type { RefKind, TagOption } from '../types/tag.types'
import type { ReadmeDoc } from '../types/blob.types'
import type { Commit } from '../types/commit.types'
import type { LanguageBytes, RepoAboutValue, RepoInfo, RepoLink } from '../types/repo.types'
import type { RepoSummary, TreeListing } from '../types/tree.types'

const props = defineProps<{
  repo: RepoInfo
  path: string
  listing?: TreeListing | null
  summary?: RepoSummary | null
  /** The folder does not exist (`path_not_found`). */
  missing?: boolean
  /** Only the policy file exists: the quick setup shows above the file list. */
  policyOnly?: boolean
  /** The folder's README, when it has one. */
  readme?: ReadmeDoc | null
  me?: string
  now?: Date
  /** Branch the links keep; omitted is the default branch. */
  branch?: string
  /** Branches for the toolbar picker, with ahead and behind against the default branch. */
  branches?: BranchSummary[]
  /** Where the picker's View all and the toolbar's Branches link go. */
  branchesHref?: string
  /** Toolbar count for the Branches link; defaults to the length of `branches`. */
  branchCount?: number
  branchesLoading?: boolean
  branchesError?: string
  /** The clone command shown in the Clone menu and the empty-repository setup box. */
  cloneCommand?: string
  /** HTTPS clone address; with it the toolbar shows the Clone menu. */
  httpsUrl?: string
  sshUrl?: string
  /** SSH clone address; the Code menu and the empty-repository setup show it as the SSH tab. */
  sshCommand?: string
  /** Adds the Download ZIP row to the Code menu (emits `download`). */
  downloadZip?: boolean
  /** Shows the Go to file button in the toolbar (emits `goToFile`). */
  goToFile?: boolean
  /** Tags entry in the toolbar (a link with `tagCount`, else a not-supported placeholder) and the picker's View all tags. */
  tagsHref?: string
  tagCount?: number
  /** Tags for the picker's Tags tab; omitted keeps the not-supported state there. */
  tags?: TagOption[]
  tagsLoading?: boolean
  tagsError?: string
  /** Whether the ref in view is a branch, a tag or a commit id; omitted is a branch. */
  currentKind?: RefKind
  /** Other documents (CONTRIBUTING and so on) shown as tabs after README. */
  readmeOthers?: ReadmeDoc[]
  /** About block; shown when given, above the toolbar on narrow screens. `canEdit` adds the edit dialog. */
  about?: {
    description?: string | null
    links?: RepoLink[]
    topics?: string[]
    stars?: number
    watching?: number
    forks?: number
    languages?: LanguageBytes[]
    canEdit?: boolean
  }
  aboutBusy?: boolean
  aboutError?: string
  /** Default-branch commits since `commitActivitySince(now)` for Contributors; null reads as loading, omitted hides it. */
  commits?: Commit[] | null
  commitsError?: string
  commitsTruncated?: boolean
}>()

const emit = defineEmits<{
  select: [name: string, kind: RefKind]
  goToFile: []
  download: []
  aboutSave: [value: RepoAboutValue]
  aboutCancel: []
}>()
/** Whether the About edit dialog is open; the pencil opens it, Cancel closes it, the app closes it after a save. */
const aboutEditing = defineModel<boolean>('aboutEditing', { default: false })

function cancelAbout() {
  aboutEditing.value = false
  emit('aboutCancel')
}

// Languages sit below Contributors, so About is given everything else.
const aboutBlock = computed(() => props.about && { ...props.about, languages: undefined })
const hasContributors = computed(() => props.commits !== undefined || !!props.commitsError)
const hasSide = computed(() => !!(props.summary || props.about || hasContributors.value))

const crumbs = computed(() => breadcrumbs(props.repo, props.path, props.branch))
const toolbarBranches = computed(() =>
  props.branches?.length || props.branchesLoading || props.branchesError
    ? (props.branches ?? [])
    : undefined,
)
const emptyRepo = computed(
  () => !props.missing && !props.path && !!props.listing && props.listing.entries.length === 0,
)
</script>

<template>
  <PynPageColumns :sticky="false" side-label="Repository summary">
    <div :class="styles.main">
      <div v-if="aboutBlock" :class="styles.aboveToolbar">
        <PynRepoAbout v-bind="aboutBlock" @edit="aboutEditing = true" />
      </div>
      <PynBranchBar
        v-if="summary && !emptyRepo"
        :branch="branch ?? summary.default_branch"
        :branches="toolbarBranches"
        :branches-loading="branchesLoading"
        :branches-error="branchesError"
        :branches-href="branchesHref"
        :branch-count="branchCount ?? branches?.length"
        show-tags
        :tags-href="tagsHref"
        :tag-count="tagCount"
        :tags="tags"
        :tags-loading="tagsLoading"
        :tags-error="tagsError"
        :current-kind="currentKind"
        :go-to-file="goToFile"
        :now="now"
        @select="(name, kind) => emit('select', name, kind)"
        @go-to-file="emit('goToFile')"
      >
        <template v-if="path" #default><PynBreadcrumb :crumbs="crumbs" /></template>
        <template v-if="httpsUrl" #actions>
          <PynCloneMenu
            :https-url="httpsUrl"
            :ssh-url="sshUrl"
            :command="cloneCommand ?? `pyn clone ${repo.owner}/${repo.name}`"
            :ssh-command="sshCommand"
            :download-zip="downloadZip"
            @download="emit('download')"
          />
        </template>
      </PynBranchBar>
      <slot name="compare" />
      <div v-if="missing" :class="styles.missing" role="alert">
        <p>
          There is no folder <code>/{{ path }}</code> in this repository.
        </p>
        <a :href="treePath(repo, '', branch)">Back to the top</a>
      </div>
      <PynQuickSetup
        v-if="!missing && (emptyRepo || policyOnly)"
        :name="repo.name"
        :command="cloneCommand ?? `pyn clone ${repo.owner}/${repo.name}`"
        :https-url="httpsUrl"
        :ssh-url="sshUrl"
        :policy-only="policyOnly && !emptyRepo"
      />
      <PynTree
        v-if="!missing && !emptyRepo && listing"
        :entries="listing.entries"
        :owner="repo.owner"
        :name="repo.name"
        :me="me"
        :now="now"
        :branch="branch"
        :path="path"
      />
      <PynReadme
        v-if="readme && !missing"
        :readme="readme"
        :others="readmeOthers"
        :owner="repo.owner"
        :name="repo.name"
        :branch="branch"
      />
    </div>
    <template v-if="hasSide" #side>
      <PynRepoAbout
        v-if="aboutBlock"
        v-bind="aboutBlock"
        :class="styles.railAbout"
        @edit="aboutEditing = true"
      />
      <PynLockedFiles
        v-if="summary"
        :locks="summary.locks"
        :owner="repo.owner"
        :name="repo.name"
        :me="me"
        :now="now"
        order="recent"
      />
      <div v-if="hasContributors">
        <PynViewError v-if="commitsError">{{ commitsError }}</PynViewError>
        <PynContributors
          v-else-if="commits"
          :commits="commits"
          :now="now"
          :truncated="commitsTruncated"
          compact
        />
        <PynLoading v-else label="Loading contributors" variant="block" />
      </div>
      <PynRepoLanguages v-if="about?.languages?.length" :languages="about.languages" />
    </template>
    <PynRepoAboutDialog
      v-if="about?.canEdit"
      :open="aboutEditing"
      :description="about.description"
      :topics="about.topics"
      :links="about.links"
      :busy="aboutBusy"
      :error="aboutError"
      @save="emit('aboutSave', $event)"
      @cancel="cancelAbout"
    />
  </PynPageColumns>
</template>
