import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PynSupportDialog from '../components/PynSupportDialog.vue'
import PynVersionFooter from '../components/PynVersionFooter.vue'
import { qrMatrix } from '../utils/qr'

function qrDataUrl(text: string): string {
  const m = qrMatrix(text) ?? []
  const n = m.length + 8
  const d = m
    .flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')))
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const kofi = {
  label: 'Support us on Ko-fi',
  href: 'https://example.org/support',
  qrSrc: qrDataUrl('https://example.org/support'),
  color: '#72a4f2',
  icon: 'coffee',
}

const meta: Meta<typeof PynSupportDialog> = {
  title: 'Shell/PynSupportDialog',
  component: PynSupportDialog,
  args: {
    open: true,
    intro: 'Scan the code to finish on a phone, or open the page here.',
    options: [kofi],
  },
}
export default meta
type Story = StoryObj<typeof PynSupportDialog>

export const OneOption: Story = {}

export const TwoOptions: Story = {
  args: {
    options: [
      kofi,
      {
        label: 'Sponsor the project',
        href: 'https://example.org/sponsor',
        qrSrc: qrDataUrl('https://example.org/sponsor'),
        icon: 'heart',
      },
    ],
  },
}

export const WithoutQrCode: Story = {
  args: {
    intro: '',
    options: [
      {
        label: 'Support us on Ko-fi',
        href: 'https://example.org',
        color: '#72a4f2',
        icon: 'coffee',
      },
    ],
  },
}

export const OpenedFromFooter: Story = {
  args: { open: false },
  render: (args) => ({
    components: { PynSupportDialog, PynVersionFooter },
    setup: () => ({ args, open: ref(false) }),
    template: `<div style="min-height: 60vh; display: flex; flex-direction: column; justify-content: flex-end">
      <PynVersionFooter web-version="0.1.2" server-version="0.1.2" :support-button="{}" @support="open = true" />
      <PynSupportDialog v-bind="args" :open="open" @close="open = false" />
    </div>`,
  }),
}
