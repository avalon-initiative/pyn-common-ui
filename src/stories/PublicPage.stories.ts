import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynBanner from '../components/PynBanner.vue'
import PynButton from '../components/PynButton.vue'
import PynCallToAction from '../components/PynCallToAction.vue'
import PynChecklist from '../components/PynChecklist.vue'
import PynComparisonTable from '../components/PynComparisonTable.vue'
import PynFaq from '../components/PynFaq.vue'
import PynFeatureGrid from '../components/PynFeatureGrid.vue'
import PynFeatureSection from '../components/PynFeatureSection.vue'
import PynHero from '../components/PynHero.vue'
import PynIcon from '../components/PynIcon.vue'
import PynInstallBlock from '../components/PynInstallBlock.vue'
import PynModeExplainer from '../components/PynModeExplainer.vue'
import PynModeText from '../components/PynModeText.vue'
import PynPlanCard from '../components/PynPlanCard.vue'
import PynPlanGrid from '../components/PynPlanGrid.vue'
import PynSection from '../components/PynSection.vue'
import PynSegmentedControl from '../components/PynSegmentedControl.vue'
import PynShell from '../components/PynShell.vue'
import PynSiteFooter from '../components/PynSiteFooter.vue'
import PynTopBar from '../components/PynTopBar.vue'
import PynTree from '../components/PynTree.vue'
import PynViewAction from '../components/PynViewAction.vue'
import PynWindow from '../components/PynWindow.vue'
import PynWorkflowStrip from '../components/PynWorkflowStrip.vue'
import {
  featureItems,
  heroLede,
  installLines,
  installPoints,
  modePaths,
  platformFooter,
  policy,
  workflowSteps,
} from './platform-data'
import { pictureEntries, pictureNow, pictureTabs, pictureTerminal } from './product-picture-data'
import { columns, faq, features, footerColumns, groups, periods } from './public-page-data'

const meta: Meta = {
  title: 'Public/Page',
  parameters: { layout: 'fullscreen' },
}
export default meta

const components = {
  PynBanner,
  PynChecklist,
  PynComparisonTable,
  PynFaq,
  PynFeatureSection,
  PynHero,
  PynPlanCard,
  PynPlanGrid,
  PynSegmentedControl,
  PynShell,
  PynSiteFooter,
  PynTopBar,
  PynViewAction,
}

/** A flush shell: banner under the top bar, full-bleed sections and the site footer. */
export const Composed: StoryObj = {
  render: () => ({
    components,
    setup: () => ({
      banner: ref(true),
      period: ref('month'),
      columns,
      faq,
      features,
      footerColumns,
      groups,
      periods,
    }),
    template: `
      <PynShell flush>
        <template #top><PynTopBar signed-out theme="system" /></template>
        <template v-if="banner" #banner>
          <PynBanner label="Label" href="#" link-label="Learn more" dismissible @dismiss="banner = false">Sample announcement text.</PynBanner>
        </template>
        <PynHero eyebrow="Eyebrow text" heading="A large headline for the page" lede="A lede paragraph of sample text.">
          <template #actions><PynViewAction href="#" primary>Primary action</PynViewAction><PynViewAction href="#">Secondary action</PynViewAction></template>
        </PynHero>
        <PynFeatureSection eyebrow="Eyebrow" heading="Plans" lede="A lede paragraph of sample text.">
          <PynSegmentedControl v-model="period" legend="Billing period" :options="periods" />
          <PynPlanGrid style="margin-top:var(--pyn-space-6)">
            <PynPlanCard name="Plan A" :price="{ amount: '$X' }" :action="{ label: 'Choose Plan A', href: '#' }" :features="features" />
            <PynPlanCard name="Plan B" featured :tag="{ label: 'Tag text' }" :price="{ amount: '$Y', unit: 'per month' }"
              :action="{ label: 'Choose Plan B', href: '#', primary: true }" lead="Everything in Plan A, plus" :features="features" />
          </PynPlanGrid>
        </PynFeatureSection>
        <PynFeatureSection heading="Compare">
          <PynComparisonTable caption="Compare plans" :columns="columns" :groups="groups" />
        </PynFeatureSection>
        <PynFeatureSection heading="Questions">
          <PynFaq :items="faq" />
        </PynFeatureSection>
        <template #footer>
          <PynSiteFooter brand="PYN" brand-href="#" tagline="A short tagline." :columns="footerColumns" copyright="© Example" />
        </template>
      </PynShell>`,
  }),
}

/** A short flush page: the footer stays at the bottom of the window. */
export const ShortPage: StoryObj = {
  render: () => ({
    components,
    setup: () => ({ footerColumns }),
    template: `
      <PynShell flush>
        <template #top><PynTopBar signed-out theme="system" /></template>
        <PynFeatureSection heading="A short page" lede="Only a little content." />
        <template #footer><PynSiteFooter :columns="footerColumns" copyright="© Example" /></template>
      </PynShell>`,
  }),
}

const terminalColor = {
  prompt: 'var(--pyn-text)',
  error: 'var(--pyn-danger)',
  muted: 'var(--pyn-text-muted)',
  ok: 'var(--pyn-success)',
}

/**
 * A hero whose media is a product picture: framed windows built from library components and
 * demo rows. The figure carries the description; its windows are inert, so nothing in it is a stop.
 */
export const ProductPicture: StoryObj = {
  render: () => ({
    components: { PynButton, PynHero, PynIcon, PynTree, PynWindow },
    setup: () => ({
      entries: pictureEntries,
      now: pictureNow,
      tabs: pictureTabs,
      lines: pictureTerminal.map((l) => ({ ...l, color: terminalColor[l.kind] })),
    }),
    template: `
      <PynHero eyebrow="Eyebrow text" heading="A large headline for the page" lede="A lede paragraph of sample text.">
        <template #actions>
          <PynButton href="#signup" size="lg" label="Primary action" />
          <PynButton href="#docs" size="lg" variant="secondary" label="Secondary action" />
        </template>
        <template #media>
          <figure style="margin:0" role="img" aria-label="Illustration of a repository: shared files edit freely, exclusive files show who holds each lock, and a terminal shows a second person's lock refused.">
            <div inert style="display:flex;flex-wrap:wrap;gap:var(--pyn-space-4);align-items:flex-start">
              <PynWindow :tabs="tabs" tabs-label="Repository" style="flex:5 1 32rem">
                <template #title>
                  <span><span style="color:var(--pyn-text-muted);font-weight:400">acme /</span> skyrunner</span>
                  <span style="display:inline-flex;gap:var(--pyn-space-1);align-items:center;font-size:var(--pyn-text-sm);font-weight:500"><PynIcon name="branch" />main</span>
                </template>
                <PynTree :entries="entries" owner="acme" name="skyrunner" :now="now" />
              </PynWindow>
              <PynWindow heading="bob's terminal" style="flex:3 1 18rem">
                <pre style="margin:0;padding:var(--pyn-space-4);overflow-x:auto;background:var(--pyn-bg-inset);font-size:var(--pyn-text-sm);line-height:1.7"><template v-for="(l, i) in lines" :key="i"><span v-if="l.kind === 'prompt'" style="color:var(--pyn-text-muted)">$ </span><span :style="{ color: l.color }">{{ l.text }}</span>{{ '\\n' }}</template></pre>
              </PynWindow>
            </div>
            <figcaption style="margin-top:var(--pyn-space-4);color:var(--pyn-text-muted);font-size:var(--pyn-text-xs)">Illustration. Names, paths and output are examples.</figcaption>
          </figure>
        </template>
      </PynHero>`,
  }),
}

/** The platform page with real copy: every public section in order, then the footer. */
export const Platform: StoryObj = {
  render: () => ({
    components: {
      PynButton,
      PynCallToAction,
      PynFeatureGrid,
      PynFeatureSection,
      PynHero,
      PynInstallBlock,
      PynModeExplainer,
      PynModeText,
      PynSection,
      PynShell,
      PynSiteFooter,
      PynTopBar,
      PynViewAction,
      PynWorkflowStrip,
    },
    setup: () => ({
      featureItems,
      heroLede,
      installLines,
      installPoints,
      modePaths,
      platformFooter,
      policy,
      workflowSteps,
    }),
    template: `
      <PynShell flush>
        <template #top><PynTopBar signed-out theme="system" /></template>
        <PynHero eyebrow="Version control, built from the ground up" :lede="heroLede">
          <template #heading><PynModeText mode="shared">Merge</PynModeText> what can be merged, <PynModeText mode="exclusive">lock</PynModeText> what shouldn't be.</template>
          <template #actions>
            <PynButton href="#install" size="lg" label="Get started" />
            <PynButton href="#docs" size="lg" variant="secondary" label="Read the docs" />
          </template>
        </PynHero>
        <PynFeatureSection eyebrow="Policy" heading="Shared or exclusive, path by path"
          lede="One versioned file, .pyn/pyn.toml, says which paths are merged and which are locked. The server checks it on every push, so the rule holds for every client.">
          <PynModeExplainer :policy="policy" :paths="modePaths" />
        </PynFeatureSection>
        <PynSection heading="Built for teams that mix code and art" subtle>
          <PynFeatureGrid :items="featureItems" />
        </PynSection>
        <PynSection heading="Lock, edit, push"
          lede="The commands are familiar, and pyn lock comes first. pyn is built from the ground up with its own storage, diff, merge, locking and protocol; it never runs git or loads a git library.">
          <PynWorkflowStrip :steps="workflowSteps" label="Working on a locked file" />
        </PynSection>
        <PynInstallBlock id="install" eyebrow="Your server" heading="Self-host in minutes"
          lede="One script installs the server and the web app on your own machine and sets up the pyn command."
          :lines="installLines" :points="installPoints">
          <template #actions><PynViewAction href="#getting-started">Read the install guide</PynViewAction></template>
        </PynInstallBlock>
        <PynCallToAction heading="Keep your code and your art in one repository"
          lede="pyn is open source under the Apache 2.0 licence. Run your own server and start with pyn lock.">
          <template #actions>
            <PynButton href="#getting-started" size="lg" label="Get started" />
            <PynButton href="#source" size="lg" variant="secondary" label="View the source" />
          </template>
        </PynCallToAction>
        <template #footer>
          <PynSiteFooter brand="pyn" brand-href="#" tagline="Merge what can be merged, lock what shouldn't be."
            :columns="platformFooter" copyright="Apache-2.0" />
        </template>
      </PynShell>`,
  }),
}
