import type { Meta, StoryObj } from '@storybook/vue3'
import PynAuthLayout from '../components/PynAuthLayout.vue'
import PynSignIn from '../components/PynSignIn.vue'

const links = [{ label: 'Documentation', href: 'https://docs.example.org' }]

const meta: Meta<typeof PynAuthLayout> = {
  title: 'Account/PynAuthLayout',
  component: PynAuthLayout,
  parameters: { layout: 'fullscreen' },
  args: { picture: 'workbench', links, version: '0.4.7' },
  render: (args) => ({
    components: { PynAuthLayout, PynSignIn },
    setup: () => ({ args }),
    template: `<PynAuthLayout v-bind="args"><PynSignIn registration="invite" home-href="/" /></PynAuthLayout>`,
  }),
}
export default meta
type Story = StoryObj<typeof PynAuthLayout>

/** The page around `PynSignIn`; setup, second factor, device approval, password pages and invitations use it the same way. */
export const Default: Story = {}

const pinned = (scheme: 'light' | 'dark'): Story => ({
  render: (args) => ({
    components: { PynAuthLayout, PynSignIn },
    setup: () => ({ args }),
    template: `<div style="color-scheme: ${scheme}"><PynAuthLayout v-bind="args"><PynSignIn registration="invite" /></PynAuthLayout></div>`,
  }),
})
export const Light: Story = pinned('light')
export const Dark: Story = pinned('dark')

/** The panel alone, with a slim strip of the picture above it. */
export const Phone: Story = { parameters: { viewport: { defaultViewport: 'mobile1' } } }

/** A server with single sign-on only: no user name and password form. */
export const SingleSignOnOnly: Story = {
  render: (args) => ({
    components: { PynAuthLayout, PynSignIn },
    setup: () => ({ args }),
    template: `<PynAuthLayout v-bind="args"><PynSignIn :registration="null" :password-sign-in="false" :external="{ name: 'Acme SSO', sign_in_url: '/auth/sso' }" /></PynAuthLayout>`,
  }),
}

/** A host's own name, line and links take the place of the defaults. */
export const OwnName: Story = {
  args: {
    name: 'Acme Studio',
    line: 'Shared work, one hand at a time.',
    links: [
      { label: 'Handbook', href: 'https://handbook.example.org' },
      { label: 'Support', href: 'https://support.example.org' },
    ],
  },
}

/** The `caption` slot replaces the card's content. */
export const OwnCaption: Story = {
  render: (args) => ({
    components: { PynAuthLayout, PynSignIn },
    setup: () => ({ args }),
    template: `<PynAuthLayout v-bind="args"><template #caption><strong>Acme Studio</strong> internal sign-in</template><PynSignIn registration="invite" /></PynAuthLayout>`,
  }),
}

/** An empty line shows no card. */
export const NoCard: Story = { args: { line: '' } }

/** A host's own wording, for translations. */
export const OwnTexts: Story = {
  args: {
    texts: {
      line: 'Fusionner ce qui peut l’être. Verrouiller le reste.',
      version: 'Version {version}',
    },
  },
}

/** No picture: the plain side with the line. */
export const NoPicture: Story = { args: { picture: 'none' } }

export const Workbench: Story = { args: { picture: 'workbench' } }
export const Rails: Story = { args: { picture: 'rails' } }
export const City: Story = { args: { picture: 'city' } }
export const Station: Story = { args: { picture: 'station' } }
export const Library: Story = { args: { picture: 'library' } }

const added = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10"><rect width="16" height="10" fill="${fill}"/><circle cx="12" cy="3" r="1.5" fill="#fff"/></svg>`)}`

/** A picture added by the host: an image file shown in an `img`, with an optional one for dark. */
export const AddedPicture: Story = {
  args: {
    picture: 'studio',
    pictures: [{ id: 'studio', src: added('#4f7bd9'), srcDark: added('#1b2a5c') }],
  },
}
