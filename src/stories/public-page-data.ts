import type {
  ComparisonColumn,
  ComparisonGroup,
  FaqItem,
  SegmentOption,
  SiteFooterColumn,
} from '../types/public-page.types'

export const footerColumns: SiteFooterColumn[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Plans', href: '#plans' },
      { label: 'Explore repositories', href: '#explore' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '#docs' },
      { label: 'Quickstart', href: '#quickstart' },
      { label: 'Source code', href: '#source' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'Contact', href: '#contact' },
      { label: 'Terms', href: '#terms' },
      { label: 'Privacy', href: '#privacy' },
    ],
  },
]

export const periods: SegmentOption[] = [
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly', note: 'Save X%' },
]

export const features = ['Feature one', 'Feature two', 'Feature three', 'Feature four']

export const columns: ComparisonColumn[] = [
  { id: 'a', label: 'Plan A', detail: '$X' },
  { id: 'b', label: 'Plan B', detail: '$Y / month' },
  { id: 'c', label: 'Plan C', detail: '$Z per user / month', featured: true },
  { id: 'd', label: 'Plan D', detail: 'Contact us' },
]

export const groups: ComparisonGroup[] = [
  {
    label: 'Group one',
    rows: [
      { label: 'Limit one', values: { a: 'N units', b: 'N units', c: 'N units', d: 'Custom' } },
      { label: 'Feature one', values: { a: false, b: true, c: true, d: true } },
      { label: 'Feature two', values: { a: true, b: true, c: true, d: true } },
    ],
  },
  {
    label: 'Group two',
    rows: [
      { label: 'Feature three', values: { a: false, b: false, c: false, d: true } },
      {
        label: 'Feature four',
        values: { a: 'Text', b: 'Text', c: 'Longer text that wraps', d: 'Text' },
      },
    ],
  },
]

export const faq: FaqItem[] = [
  { question: 'Question one?', answer: 'Answer one, a sentence or two of sample text.' },
  { question: 'Question two?', answer: 'Answer two, a sentence or two of sample text.' },
  { question: 'Question three?', answer: 'Answer three, a sentence or two of sample text.' },
]
