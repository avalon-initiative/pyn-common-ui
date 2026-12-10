<script setup lang="ts">
import { computed } from 'vue'
import PynActivity from './PynActivity.vue'
import PynBranchBar from './PynBranchBar.vue'
import PynBreadcrumb from './PynBreadcrumb.vue'
import PynCloneMenu from './PynCloneMenu.vue'
import PynRepoBranches from './PynRepoBranches.vue'
import PynPageColumns from './PynPageColumns.vue'
import PynLockedFiles from './PynLockedFiles.vue'
import PynQuickSetup from './PynQuickSetup.vue'
import PynReadme from './PynReadme.vue'
import PynRepoAbout from './PynRepoAbout.vue'
import PynRepoAboutDialog from './PynRepoAboutDialog.vue'
import PynRepoDetails from './PynRepoDetails.vue'
import PynTree from './PynTree.vue'
import styles from '../styles/PynRepoLanding.module.scss'
import { breadcrumbs, treePath } from '../state/tree.state'
import { lockLimitSource } from '../state/lock-limit.state'
import type { BranchSummary } from '../types/branch.types'
import type { RefKind, TagOption } from '../types/tag.types'
import type { ReadmeDoc } from '../types/blob.types'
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
  /** Branches for the side rail; defaults to `branches`, of which the rail shows the first 5. */
  railBranches?: BranchSummary[]
  /** Where the rail's Branches panel links to; with `branches` it shows the panel. */
  branchesHref?: string
  /** Hides the rail's Branches panel; the toolbar link and picker keep `branchesHref`. */
  hideRailBranches?: boolean
  /** Most activity entries the rail lists; defaults to 5. */
  activityMax?: number
  /** Where the rail's Recent activity "View all" links to. */
  activityHref?: string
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

const crumbs = computed(() => breadcrumbs(props.repo, props.path, props.branch))
const toolbarBranches = computed(() =>
  props.branches?.length || props.branchesLoading || props.branchesError
    ? (props.branches ?? [])
    : undefined,
)
const sideBranches = computed(() => props.railBranches ?? props.branches)
const emptyRepo = computed(
  () => !props.missing && !props.path && !!props.listing && props.listing.entries.length === 0,
)
</script>

<template>
  <PynPageColumns :sticky="false" side-label="Repository summary">
    <div :class="styles.main">
      <div v-if="about" :class="styles.aboveToolbar">
        <PynRepoAbout v-bind="about" @edit="aboutEditing = true" />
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
    <template v-if="summary" #side>
      <PynRepoAbout
        v-if="about"
        v-bind="about"
        :class="styles.railAbout"
        @edit="aboutEditing = true"
      />
      <PynRepoDetails
        :owner="repo.owner"
        :visibility="repo.visibility"
        :lease-hours="repo.lease_hours"
        :max-lease-hours="repo.max_lease_hours"
        :max-locks="repo.max_locks_per_user"
        :max-locks-source="
          repo.max_locks_per_user === undefined ? undefined : lockLimitSource(repo)
        "
        :created-at="repo.created_at"
        :updated-at="summary.updated_at"
        :files="summary.files"
        :exclusive-files="summary.exclusive_files"
        :shared-files="summary.shared_files"
        :now="now"
      />
      <PynRepoBranches
        v-if="!hideRailBranches && (sideBranches?.length || branchesHref)"
        :branches="sideBranches"
        :default-branch="summary.default_branch"
        :href="branchesHref"
        :now="now"
      />
      <PynLockedFiles
        :locks="summary.locks"
        :owner="repo.owner"
        :name="repo.name"
        :me="me"
        :now="now"
      />
      <PynActivity :entries="summary.activity" :max="activityMax" :href="activityHref" :now="now" />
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
