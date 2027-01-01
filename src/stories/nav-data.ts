import { sectionGroups } from '../state/nav.state'
import type { NavItem } from '../state/shell.state'
import type { NavGroup } from '../types/shell.types'

export const globalItems: NavItem[] = [
  { id: 'home', label: 'Home', href: '/', icon: 'home' },
  { id: 'issues', label: 'Issues', href: '/_/issues', icon: 'issue', badge: 3 },
  { id: 'pulls', label: 'Pull requests', href: '/_/pulls', icon: 'pull-request', badge: 1 },
  { id: 'locks', label: 'My locks', href: '/_/locks', icon: 'lock', badge: 1 },
  { id: 'repos', label: 'Repositories', href: '/_/repos', icon: 'repo' },
  { id: 'orgs', label: 'Organizations', href: '/_/orgs', icon: 'building' },
  { id: 'explore', label: 'Explore', href: '/_/explore', icon: 'globe' },
]

/** The person's pages, pinned under a repository's or organization's own. */
export const pinnedItems: NavItem[] = [
  { ...globalItems[0]!, id: 'your-home' },
  { ...globalItems[1]!, id: 'your-issues' },
  { ...globalItems[2]!, id: 'your-pulls', badge: 0 },
  { ...globalItems[3]!, id: 'your-locks', label: 'Locks', badge: 12 },
]

const repo = '/avalon/forge-game'
export const repoGroups: NavGroup[] = [
  { id: 'code', items: [{ id: 'code', label: 'Code', href: repo, icon: 'code' }] },
  {
    id: 'plan',
    heading: 'Plan',
    items: [
      {
        id: 'issues',
        label: 'Issues',
        href: `${repo}/issues`,
        icon: 'issue',
        badge: 6,
        children: [
          { id: 'all-issues', label: 'All issues', href: `${repo}/issues` },
          { id: 'my-issues', label: 'Assigned to you', href: `${repo}/issues/assigned` },
          { id: 'labels', label: 'Labels', href: `${repo}/labels` },
        ],
      },
      { id: 'milestones', label: 'Milestones', href: `${repo}/milestones`, icon: 'milestone' },
      { id: 'boards', label: 'Boards', href: '', icon: 'board', later: true },
    ],
  },
  {
    id: 'build',
    heading: 'Build',
    items: [{ id: 'pipelines', label: 'Pipelines', href: '', icon: 'pipeline', later: true }],
  },
  {
    id: 'understand',
    heading: 'Understand',
    items: [
      { id: 'insights', label: 'Insights', href: `${repo}/insights`, icon: 'insights' },
      { id: 'policy', label: 'Policy', href: `${repo}/policy`, icon: 'shield' },
    ],
  },
  {
    id: 'manage',
    heading: 'Manage',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        href: `${repo}/settings`,
        icon: 'settings',
        children: [
          { id: 'general', label: 'General', href: `${repo}/settings` },
          { id: 'members', label: 'Collaborators and teams', href: `${repo}/settings/members` },
          { id: 'webhooks', label: 'Webhooks', href: `${repo}/settings/webhooks` },
        ],
      },
    ],
  },
]

/** The person's destinations sit on top: organization pages have no rail beside them. */
export const orgGroups: NavGroup[] = [
  { id: 'you', items: globalItems.slice(0, 4) },
  {
    id: 'org',
    items: [
      { id: 'overview', label: 'Overview', href: '/avalon', icon: 'home' },
      { id: 'repos', label: 'Repositories', href: '/avalon/-/repos', icon: 'repo', badge: 6 },
    ],
  },
  {
    id: 'plan',
    heading: 'Plan',
    items: [
      { id: 'issues', label: 'Issues', href: '', icon: 'issue', later: true },
      { id: 'boards', label: 'Boards', href: '', icon: 'board', later: true },
    ],
  },
  {
    id: 'people',
    heading: 'People',
    items: [
      { id: 'teams', label: 'Teams', href: '/avalon/-/teams', icon: 'users', badge: 3 },
      { id: 'people', label: 'People', href: '/avalon/-/people', icon: 'users', badge: 9 },
    ],
  },
  {
    id: 'manage',
    heading: 'Manage',
    items: [
      { id: 'usage', label: 'Usage', href: '/avalon/-/usage', icon: 'database' },
      { id: 'audit', label: 'Audit log', href: '/avalon/-/audit', icon: 'list' },
      { id: 'settings', label: 'Settings', href: '/avalon/-/settings', icon: 'settings' },
    ],
  },
]

export const homeGroups: NavGroup[] = [
  { id: 'top', items: globalItems.slice(0, 4) },
  { id: 'browse', heading: 'Browse', items: globalItems.slice(4) },
  {
    id: 'recent',
    heading: 'Recent repositories',
    searchable: true,
    items: ['avalon/forge-game', 'avalon/engine-tools', 'root/dotfiles'].map((slug) => ({
      id: slug,
      label: slug,
      href: `/${slug}`,
      icon: 'repo',
    })),
  },
]

const section = (id: string, label: string, icon: string, group: string) => ({
  id,
  label,
  icon,
  group,
  href: `${repo}/settings/${id}`,
})
export const settingsGroups = sectionGroups([
  section('general', 'General', 'settings', 'General'),
  section('members', 'Collaborators and teams', 'users', 'Access'),
  section('roles', 'Roles', 'shield', 'Access'),
  section('policy', 'Policy', 'branch', 'Policy and branches'),
  section('rules', 'Rules', 'list', 'Policy and branches'),
  section('labels', 'Labels', 'tag', 'Policy and branches'),
  section('webhooks', 'Webhooks', 'globe', 'Integrations'),
  section('storage', 'Storage', 'database', 'Storage and audit'),
  section('audit', 'Audit log', 'list', 'Storage and audit'),
])
