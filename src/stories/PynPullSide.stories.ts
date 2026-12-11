import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, ref } from 'vue'
import PynPullSide from '../components/PynPullSide.vue'
import { closedPull, emptyPull, openPull, reviewedPull } from './pull-request-data'

const meta: Meta<typeof PynPullSide> = {
  title: 'Pull requests/PynPullSide',
  component: PynPullSide,
  decorators: [() => ({ template: '<div style="width: 18.5rem"><story /></div>' })],
  args: { pull: openPull, canManage: true },
}
export default meta
type Story = StoryObj<typeof PynPullSide>

export const Open: Story = {}
export const Closed: Story = { args: { pull: closedPull } }
export const NoParticipants: Story = { args: { pull: emptyPull } }
export const ReadOnly: Story = { args: { canManage: false } }
export const Reviewers: Story = {
  args: {
    pull: reviewedPull,
    canRequestReviewers: true,
    reviewerCandidates: ['alex', 'sam', 'riley'],
  },
}
const searching = {
  pull: reviewedPull,
  canRequestReviewers: true,
  reviewerSearchable: true,
  reviewerCandidates: ['alex', 'sam', 'riley'],
}
export const ReviewerSearch: Story = { args: { ...searching, reviewerHasMore: true } }
export const ReviewerSearchLoading: Story = {
  args: { ...searching, reviewerCandidates: [], reviewerSearchBusy: true },
}
export const ReviewerSearchFailed: Story = {
  args: { ...searching, reviewerSearchError: 'Could not search. Try again.' },
}
/** Filters and pages as an app would. */
export const ReviewerSearchPaged: Story = {
  args: { ...searching },
  render: (args) => ({
    components: { PynPullSide },
    setup() {
      const all = Array.from({ length: 24 }, (_, i) => `reviewer-${String(i + 1).padStart(2, '0')}`)
      const query = ref('')
      const size = ref(8)
      const found = computed(() => all.filter((u) => u.includes(query.value.toLowerCase())))
      const search = (q: string) => {
        query.value = q
        size.value = 8
      }
      return { args, found, size, search }
    },
    template: `<PynPullSide v-bind="args" :reviewer-candidates="found.slice(0, size)"
      :reviewer-has-more="found.length > size" @search-reviewers="search" @more-reviewers="size += 8" />`,
  }),
}
export const ReviewersReadOnly: Story = { args: { pull: reviewedPull } }
