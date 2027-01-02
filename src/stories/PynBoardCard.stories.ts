import type { Meta, StoryObj } from '@storybook/vue3'
import PynBoardCard from '../components/PynBoardCard.vue'
import { board, columns, sprints } from './board-data'
import { issueLabels, issueTeams } from './issue-data'

const meta: Meta<typeof PynBoardCard> = {
  title: 'Boards/PynBoardCard',
  component: PynBoardCard,
  args: { card: columns[1]!.items[0], statuses: board.statuses },
  decorators: [() => ({ template: '<ul style="width: 17rem; list-style: none"><story /></ul>' })],
}
export default meta
type Story = StoryObj<typeof PynBoardCard>

export const Card: Story = {}
/** Read by `scripts/alignment.mjs`. */
export const ChipsTogether: Story = {
  args: {
    sprints,
    showSprint: true,
    card: {
      ...columns[1]!.items[0]!,
      sprint: 2,
      carriedOver: true,
      issue: {
        ...columns[1]!.items[0]!.issue,
        labels: issueLabels.slice(0, 1),
        teamAssignees: issueTeams.slice(0, 1),
      },
    },
  },
}
