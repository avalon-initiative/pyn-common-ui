import type { IssueContactLink, IssueTemplate } from '../types/issue-form.types'

export const contactLinks: IssueContactLink[] = [
  { name: 'Questions', url: 'https://example.com/discussions', about: 'Ask the community' },
  { name: 'Security report', url: 'https://example.com/security', about: 'Report it privately' },
]

export const issueTemplates: IssueTemplate[] = [
  {
    id: 'bug',
    name: 'Bug report',
    description: "Something isn't working as expected",
    title: '[Bug] ',
    labels: ['bug'],
    type: 'bug',
    assignees: ['alex'],
    fields: [
      {
        id: 'intro',
        type: 'markdown',
        label: '',
        value: 'Thanks for the report. Please search the existing issues first.',
      },
      { id: 'version', type: 'input', label: 'Version', placeholder: 'v0.5.0', required: true },
      {
        id: 'what',
        type: 'textarea',
        label: 'What happened?',
        placeholder: 'What you did, what you saw, what you expected',
        required: true,
      },
      {
        id: 'os',
        type: 'dropdown',
        label: 'Operating system',
        options: ['Linux', 'macOS', 'Windows'],
      },
      {
        id: 'areas',
        type: 'checkboxes',
        label: 'Affected areas',
        description: 'Pick every one that applies.',
        options: ['Command line', 'Web', 'Server'],
      },
      {
        id: 'checks',
        type: 'checkboxes',
        label: 'Before submitting',
        options: [{ label: 'I searched the existing issues', required: true }],
      },
    ],
  },
  {
    id: 'feature',
    name: 'Feature request',
    description: 'Suggest an improvement or new capability',
    title: '[Feature] ',
    labels: ['enhancement'],
    fields: [
      {
        id: 'problem',
        type: 'textarea',
        label: 'What problem are you trying to solve?',
        placeholder: 'e.g. a concrete situation where the current behavior falls short',
        required: true,
      },
      {
        id: 'approach',
        type: 'textarea',
        label: 'Proposed approach (optional)',
        placeholder: 'Rough ideas welcome.',
      },
    ],
  },
]
