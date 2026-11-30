// Public page components: footer, banner, hero, sections, segmented control, plans, comparison, FAQ.
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'
import {
  PynBanner,
  PynChecklist,
  PynComparisonTable,
  PynFaq,
  PynFeatureSection,
  PynHero,
  PynPage,
  PynPlanCard,
  PynPlanGrid,
  PynPrice,
  PynSegmentedControl,
  PynShell,
  PynSiteFooter,
} from '../src'
import {
  columns,
  faq,
  features,
  footerColumns,
  groups,
  periods,
} from '../src/stories/public-page-data'

const css = (file: string) =>
  compileString(readFileSync(`src/styles/${file}`, 'utf8'), { loadPaths: ['src/styles'] }).css

describe('PynSiteFooter', () => {
  it('labels each link column by its heading', () => {
    const w = mount(PynSiteFooter, { props: { columns: footerColumns } })
    const navs = w.findAll('nav')
    expect(navs).toHaveLength(3)
    for (const nav of navs) {
      const heading = w.find(`#${nav.attributes('aria-labelledby')}`)
      expect(heading.element.tagName).toBe('H2')
      expect(nav.findAll('a').length).toBeGreaterThan(0)
    }
    expect(navs[0].find('a').attributes('href')).toBe('#features')
  })

  it('shows the brand, tagline and bottom row only when given', () => {
    const bare = mount(PynSiteFooter, { props: { columns: footerColumns } })
    expect(bare.text()).not.toContain('PYN')
    expect(bare.findAll('footer > div')).toHaveLength(1)
    const full = mount(PynSiteFooter, {
      props: {
        brand: 'PYN',
        brandHref: '/',
        tagline: 'Tagline',
        columns: footerColumns,
        copyright: '© Example',
        versions: 'v1',
      },
    })
    expect(full.find('a[href="/"]').text()).toBe('PYN')
    expect(full.text()).toContain('Tagline')
    expect(full.text()).toContain('© Example')
    expect(full.text()).toContain('v1')
    expect(full.attributes('data-site-footer')).toBeDefined()
  })
})

describe('PynBanner', () => {
  it('is a labelled region with its text, label and link', () => {
    const w = mount(PynBanner, {
      props: { label: 'New', href: '/x', linkLabel: 'Read more', regionLabel: 'Promotion' },
      slots: { default: 'Sample text.' },
    })
    expect(w.attributes('role')).toBe('region')
    expect(w.attributes('aria-label')).toBe('Promotion')
    expect(w.text()).toContain('New')
    expect(w.text()).toContain('Sample text.')
    expect(w.find('a[href="/x"]').text()).toBe('Read more')
    expect(w.find('button').exists()).toBe(false)
  })

  it('emits dismiss from a named button when dismissible', async () => {
    const w = mount(PynBanner, { props: { dismissible: true }, slots: { default: 'x' } })
    const button = w.find('button')
    expect(button.attributes('aria-label')).toBe('Dismiss announcement')
    await button.trigger('click')
    expect(w.emitted('dismiss')).toEqual([[]])
  })
})

describe('PynHero and PynFeatureSection', () => {
  it('labels the hero section by an h1 with slots for heading, actions and media', () => {
    const w = mount(PynHero, {
      props: { heading: 'Plain', eyebrow: 'Eyebrow', lede: 'Lede' },
      slots: { heading: '<em>Rich</em>', actions: '<a href="#">Go</a>', media: '<img alt="m">' },
    })
    const h1 = w.find('h1')
    expect(w.find('section').attributes('aria-labelledby')).toBe(h1.attributes('id'))
    expect(h1.find('em').text()).toBe('Rich')
    expect(w.text()).toContain('Eyebrow')
    expect(w.text()).toContain('Lede')
    expect(w.find('a').exists()).toBe(true)
    expect(w.find('img').exists()).toBe(true)
    expect(w.find('[data-layout]').attributes('data-layout')).toBe('stacked')
  })

  it('takes a heading level and a split layout', () => {
    const w = mount(PynHero, {
      props: { heading: 'H', headingLevel: 2, split: true },
      slots: { media: '<p>m</p>' },
    })
    expect(w.find('h2').text()).toBe('H')
    expect(w.find('[data-layout]').attributes('data-layout')).toBe('split')
  })

  it('renders a feature section with an h2, body and optional media', () => {
    const plain = mount(PynFeatureSection, {
      props: { heading: 'Section' },
      slots: { default: '<p id="body">b</p>' },
    })
    expect(plain.find('section').attributes('aria-labelledby')).toBe(
      plain.find('h2').attributes('id'),
    )
    expect(plain.find('#body').exists()).toBe(true)
    expect(plain.find('[data-layout]').attributes('data-layout')).toBe('single')
    const split = mount(PynFeatureSection, {
      props: { heading: 'S', flip: true, headingLevel: 3 },
      slots: { media: '<p>m</p>' },
    })
    expect(split.find('h3').exists()).toBe(true)
    expect(split.find('[data-layout]').attributes('data-layout')).toBe('split')
  })

  it('lists checklist items with decorative ticks', () => {
    const w = mount(PynChecklist, { props: { items: features } })
    expect(w.findAll('li').map((li) => li.text())).toEqual(features)
    expect(w.find('svg').attributes('aria-hidden')).toBe('true')
  })
})

describe('PynSegmentedControl', () => {
  it('is a fieldset of native radios named by its legend', () => {
    const w = mount(PynSegmentedControl, {
      props: { legend: 'Billing period', options: periods, modelValue: 'month' },
    })
    expect(w.find('fieldset legend').text()).toBe('Billing period')
    const radios = w.findAll('input[type="radio"]')
    expect(radios).toHaveLength(2)
    expect(new Set(radios.map((r) => r.attributes('name'))).size).toBe(1)
    expect((radios[0].element as HTMLInputElement).checked).toBe(true)
    expect(radios[1].element.closest('label')?.textContent).toContain('Save X%')
  })

  it('emits the chosen value and follows the model', async () => {
    const w = mount(PynSegmentedControl, {
      props: { legend: 'L', options: periods, modelValue: 'month', name: 'period' },
    })
    await w.findAll('input')[1].setValue(true)
    expect(w.emitted('update:modelValue')).toEqual([['year']])
    await w.setProps({ modelValue: 'year' })
    expect((w.findAll('input')[1].element as HTMLInputElement).checked).toBe(true)
    expect(w.find('input').attributes('name')).toBe('period')
  })

  it('shows a focus ring and keeps the choice visible in forced colors', () => {
    const out = css('PynSegmentedControl.module.scss')
    expect(out).toMatch(/\.input:focus-visible \+ \.segment \{\s*outline/)
    expect(out).toMatch(/forced-colors: active[^}]*\.input:checked \+ \.segment \{\s*outline/)
  })
})

describe('PynPrice', () => {
  it('reads a struck regular price and the offer price with hidden labels', () => {
    const w = mount(PynPrice, { props: { amount: '$X', regular: '$Y', unit: 'per month' } })
    const s = w.find('s')
    expect(s.text()).toBe('Regular price $Y')
    expect(w.find('p').text()).toContain('Offer price $X')
    expect(w.text()).toContain('per month')
  })

  it('shows a plain amount without offer labels', () => {
    const w = mount(PynPrice, { props: { amount: '$X', note: 'Note' } })
    expect(w.find('s').exists()).toBe(false)
    expect(w.text()).not.toContain('Offer price')
    expect(w.text()).toContain('Note')
  })
})

describe('PynPlanCard', () => {
  const base = { name: 'Plan A', price: { amount: '$X' }, features }

  it('is an article named by its heading with price, tag, offer, lead and features', () => {
    const w = mount(PynPlanCard, {
      props: {
        ...base,
        audience: 'For someone',
        tag: { label: 'Offer', tone: 'offer' as const },
        offer: 'Ends soon',
        lead: 'Everything in Plan B, plus',
        featured: true,
      },
    })
    const article = w.find('article')
    expect(w.find(`#${article.attributes('aria-labelledby')}`).text()).toBe('Plan A')
    expect(w.find('h3').exists()).toBe(true)
    expect(article.attributes('data-featured')).toBe('true')
    expect(w.text()).toContain('Offer')
    expect(w.text()).toContain('Ends soon')
    expect(w.text()).toContain('$X')
    expect(w.text()).toContain('Everything in Plan B, plus')
    expect(w.findAll('li')).toHaveLength(features.length)
  })

  it('renders the action as a link, a button that emits, or a disabled button', async () => {
    const link = mount(PynPlanCard, { props: { ...base, action: { label: 'Go', href: '/go' } } })
    expect(link.find('a[href="/go"]').text()).toBe('Go')
    const button = mount(PynPlanCard, { props: { ...base, action: { label: 'Go' } } })
    await button.find('button').trigger('click')
    expect(button.emitted('action')).toEqual([[]])
    const current = mount(PynPlanCard, {
      props: { ...base, action: { label: 'Current', href: '/x', disabled: true } },
    })
    expect(current.find('a').exists()).toBe(false)
    expect(current.find('button').attributes('disabled')).toBeDefined()
  })

  it('takes a custom call to action from the cta slot', () => {
    const w = mount(PynPlanCard, {
      props: { ...base, action: { label: 'Go' } },
      slots: { cta: '<a id="own" href="#">Own</a>' },
    })
    expect(w.find('#own').exists()).toBe(true)
    expect(w.find('button').exists()).toBe(false)
  })

  it('keeps the plan but hides price, tag and offer when the price is unavailable', () => {
    const w = mount(PynPlanCard, {
      props: { ...base, state: 'unavailable', tag: { label: 'Tag' }, offer: 'Offer text' },
    })
    expect(w.text()).toContain('Plan A')
    expect(w.text()).toContain('Price unavailable')
    expect(w.text()).not.toContain('$X')
    expect(w.text()).not.toContain('Tag')
    expect(w.text()).not.toContain('Offer text')
    expect(w.findAll('li')).toHaveLength(features.length)
  })

  it('shows a skeleton with hidden loading text while loading', () => {
    const w = mount(PynPlanCard, { props: { ...base, state: 'loading' } })
    expect(w.find('article').exists()).toBe(false)
    expect(w.attributes('data-state')).toBe('loading')
    expect(w.text()).toBe('Loading plan')
    expect(w.find('[aria-hidden="true"]').exists()).toBe(true)
  })

  it('stops the skeleton shimmer under reduced motion', () => {
    const out = css('PynPlanCard.module.scss')
    expect(out).toMatch(/\.bone \{[^}]*animation: shimmer/)
    expect(out).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.bone \{\s*animation: none/)
  })

  it('marks the grid busy while loading', () => {
    expect(mount(PynPlanGrid, { props: { busy: true } }).attributes('aria-busy')).toBe('true')
    expect(mount(PynPlanGrid).attributes('aria-busy')).toBeUndefined()
  })
})

describe('PynComparisonTable', () => {
  const w = mount(PynComparisonTable, {
    props: { caption: 'Compare plans', columns, groups, note: 'A note' },
  })

  it('scrolls in a focusable region named by the caption', () => {
    const region = w.find('[role="region"]')
    expect(region.attributes('tabindex')).toBe('0')
    const caption = w.find('caption')
    expect(region.attributes('aria-labelledby')).toBe(caption.attributes('id'))
    expect(caption.text()).toBe('Compare plans')
    expect(w.find('table').attributes('aria-describedby')).toBe(w.find('p').attributes('id'))
    expect(w.find('table').attributes('style')).toContain('--pyn-compare-columns: 4')
  })

  it('has column, row group and row headers', () => {
    expect(w.findAll('th[scope="col"]').map((th) => th.text())).toEqual([
      'Plan A $X',
      'Plan B $Y / month',
      'Plan C $Z per user / month',
      'Plan D Contact us',
    ])
    const groupHeads = w.findAll('th[scope="rowgroup"]')
    expect(groupHeads.map((th) => th.text())).toEqual(['Group one', 'Group two'])
    expect(groupHeads[0].attributes('colspan')).toBe('5')
    expect(w.findAll('th[scope="row"]')).toHaveLength(5)
  })

  it('gives included and not included cells text', () => {
    const row = w.findAll('tbody tr')[2]
    const cells = row.findAll('td')
    expect(cells[0].text()).toBe('—Not included')
    expect(cells[0].find('[aria-hidden="true"]').text()).toBe('—')
    expect(cells[1].text()).toBe('Included')
    expect(cells[1].find('svg').attributes('aria-hidden')).toBe('true')
    expect(w.findAll('tbody tr')[1].findAll('td')[3].text()).toBe('Custom')
  })

  it('marks the featured column on its header and cells', () => {
    expect(w.findAll('th[data-featured]').map((th) => th.text())).toEqual([
      'Plan C $Z per user / month',
    ])
    expect(w.findAll('tbody tr')[1].findAll('td')[2].classes().length).toBeGreaterThan(1)
  })

  it('lays the columns out fixed with sticky headers', () => {
    const out = css('PynComparisonTable.module.scss')
    expect(out).toMatch(/table-layout: fixed/)
    expect(out).toMatch(/\.columnHead \{\s*position: sticky;\s*top: 0/)
    expect(out).toMatch(/\.rowHead \{\s*position: sticky;\s*left: 0/)
  })
})

describe('PynFaq', () => {
  it('renders each item as details with the question in its summary', () => {
    const w = mount(PynFaq, { props: { items: faq } })
    const details = w.findAll('details')
    expect(details).toHaveLength(faq.length)
    expect(details[0].find('summary').text()).toBe(faq[0].question)
    expect(details[0].text()).toContain(faq[0].answer)
  })

  it('takes rich answers from the answer slot', () => {
    const w = mount(PynFaq, {
      props: { items: faq },
      slots: { answer: '<template #answer="{ item }"><b>{{ item.question }}</b></template>' },
    })
    expect(w.find('details b').text()).toBe(faq[0].question)
  })
})

describe('PynShell for public pages', () => {
  it('puts the banner slot between the top bar and main', () => {
    const w = mount(PynShell, {
      slots: { banner: '<div id="b">b</div>', default: 'c', footer: '<footer id="f" />' },
    })
    const order = [...w.element.children].map((el) => el.tagName)
    expect(order).toEqual(['HEADER', 'DIV', 'MAIN', 'DIV'])
    expect(w.find('#b').exists()).toBe(true)
  })

  it('drops the page column in flush mode', () => {
    const w = mount(PynShell, {
      props: { flush: true, breadcrumbs: [{ label: 'a' }, { label: 'b' }] },
      slots: { default: '<section id="s">s</section>' },
    })
    expect(w.find('main > #s').exists()).toBe(true)
    expect(w.findComponent(PynPage).exists()).toBe(false)
  })

  it('gives main the spare height so the footer sits at the bottom', () => {
    const out = css('PynShell.module.scss')
    expect(out).toMatch(/min-height: 100dvh/)
    expect(out).toMatch(/"main" 1fr "foot" auto/)
  })
})

describe('public page tokens', () => {
  const tokens = readFileSync('src/styles/tokens.css', 'utf8')

  it('defines hero and section sizes that grow on wider screens', () => {
    expect(tokens).toMatch(/--pyn-text-hero: 2\.5rem;/)
    expect(tokens).toMatch(/--pyn-text-section: 1\.875rem;/)
    expect(tokens).toMatch(
      /min-width: 63\.25rem\)[^}]*--pyn-text-hero: 4rem;\s*--pyn-text-section: 2rem;/,
    )
  })
})
