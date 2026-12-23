import type { Meta, StoryObj } from '@storybook/vue3'
import PynTree from '../components/PynTree.vue'
import { lock, now, rootEntries } from './landing-data'
import { pictureEntries, pictureNow } from './product-picture-data'
import { unknownKeySignature, verifiedSignature } from './signature-data'

const meta: Meta<typeof PynTree> = {
  title: 'Browse/PynTree',
  component: PynTree,
  args: { owner: 'acme', name: 'castle-quest', me: 'jamie', now },
}
export default meta
type Story = StoryObj<typeof PynTree>

export const Root: Story = { args: { entries: rootEntries } }
export const Empty: Story = { args: { entries: [] } }
export const OnBranch: Story = { args: { entries: rootEntries, branch: 'feature/levels' } }
export const NoLocks: Story = { args: { entries: rootEntries.slice(0, 5) } }
export const LongNames: Story = {
  args: {
    entries: [
      {
        ...rootEntries[3],
        name: 'A_Very_Long_File_Name_That_Keeps_Going_Past_The_Name_Column.uproject',
        last_change: {
          ...rootEntries[3].last_change!,
          message:
            'Rework the project settings so that the nightly build picks up the new plugin set and the long commit subject gets cut',
        },
      },
      ...rootEntries.slice(0, 2),
    ],
  },
}
export const WithSignatures: Story = {
  args: {
    entries: rootEntries.map((e, i) =>
      e.last_change && i < 2
        ? {
            ...e,
            last_change: {
              ...e.last_change,
              verification: i === 0 ? verifiedSignature : unknownKeySignature,
            },
          }
        : e,
    ),
  },
}

/** Shared files have no revision number; the commit names each version. */
export const UnnumberedShared: Story = {
  args: {
    entries: rootEntries.map((e) =>
      e.last_change && e.mode === 'shared'
        ? { ...e, last_change: { ...e.last_change, id: null, commit: '2d1461c8a9f3b7e0' } }
        : e,
    ),
  },
}

/** Every row state: folder with locked files, lease left for mine and others, last change otherwise. */
export const RowStates: Story = {
  args: {
    entries: [
      { ...rootEntries[0], locked_count: 3 },
      rootEntries[2],
      { ...rootEntries[3], mode: 'exclusive', lock: lock('Game.uproject', 'jamie', 300) },
      rootEntries[4],
      rootEntries[5],
    ],
  },
}
export const RowStatesNarrow: Story = {
  ...RowStates,
  parameters: { viewport: { defaultViewport: 'mobile1' } },
}

/** Hand-written demo rows (`product-picture-data.ts`): no server types or data needed. */
export const DemoRows: Story = {
  args: {
    entries: pictureEntries,
    owner: 'acme',
    name: 'skyrunner',
    me: undefined,
    now: pictureNow,
  },
}
