import type { NewIssue } from './issue.types'

export interface IssueFieldOption {
  label: string
  /** The box must be checked to submit; `checkboxes` only. */
  required?: boolean
}

export interface IssueContactLink {
  name: string
  /** Shown only with an `http` or `https` scheme. */
  url: string
  about?: string
}

export interface IssueFormField {
  /** Key of the field in `values`. */
  id: string
  type: 'input' | 'textarea' | 'dropdown' | 'checkboxes' | 'markdown'
  /** The field's `###` heading in the body; unused by `markdown`. */
  label: string
  description?: string
  placeholder?: string
  /** The starting value; of a `markdown` field, the text shown. */
  value?: string | string[]
  /** Choices of a `dropdown` or `checkboxes` field. */
  options?: readonly (string | IssueFieldOption)[]
  required?: boolean
  /** Lets a `dropdown` take several choices. */
  multiple?: boolean
}

/** What has been entered, by field id. */
export type IssueFormValues = Record<string, string | string[]>

export interface IssueTemplate {
  id: string
  name: string
  description?: string
  /** Put in the title to start with, such as `[Bug] `. */
  title?: string
  /** Names of labels picked to start with. */
  labels?: readonly string[]
  type?: string
  /** Accounts assigned to start with. */
  assignees?: readonly string[]
  /** Starting description of a template without `fields`. */
  body?: string
  /** Makes the template a form, which replaces the description. */
  fields?: readonly IssueFormField[]
}

/** What the new issue page reports; empty picks are left out. */
export interface NewIssueDraft extends NewIssue {
  /** Label ids. */
  labels?: number[]
  assignees?: string[]
  /** Team slugs. */
  teamAssignees?: string[]
  /** "Create more" is on: call `reset()` once created and stay on the page. */
  createMore: boolean
}
