import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import PynBanner from '../components/PynBanner.vue'
import PynChecklist from '../components/PynChecklist.vue'
import PynComparisonTable from '../components/PynComparisonTable.vue'
import PynFaq from '../components/PynFaq.vue'
import PynFeatureSection from '../components/PynFeatureSection.vue'
import PynHero from '../components/PynHero.vue'
import PynPlanCard from '../components/PynPlanCard.vue'
import PynPlanGrid from '../components/PynPlanGrid.vue'
import PynSegmentedControl from '../components/PynSegmentedControl.vue'
import PynShell from '../components/PynShell.vue'
import PynSiteFooter from '../components/PynSiteFooter.vue'
import PynTopBar from '../components/PynTopBar.vue'
import PynViewAction from '../components/PynViewAction.vue'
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
