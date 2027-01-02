import type { IssueFieldOption, IssueFormField, IssueFormValues } from '../types/issue-form.types'

/** Takes several choices: checkboxes, or a multiple dropdown. */
export const isMultiField = (f: IssueFormField): boolean =>
  f.type === 'checkboxes' || (f.type === 'dropdown' && !!f.multiple)

export const optionLabel = (o: string | IssueFieldOption): string =>
  typeof o === 'string' ? o : o.label

export const optionRequired = (o: string | IssueFieldOption): boolean =>
  typeof o !== 'string' && !!o.required

/** The values a form starts with. */
export function initialValues(fields: readonly IssueFormField[]): IssueFormValues {
  const values: IssueFormValues = {}
  for (const f of fields) {
    if (f.type === 'markdown') continue
    const given = f.value === undefined ? [] : [f.value].flat()
    values[f.id] = isMultiField(f) ? given : (given[0] ?? '')
  }
  return values
}

const picked = (v: string | string[] | undefined): string[] => [v ?? []].flat()

const filled = (f: IssueFormField, value: string | string[] | undefined): boolean => {
  const chosen = picked(value)
  if (f.required && !chosen.some((v) => v.trim())) return false
  if (f.type !== 'checkboxes') return true
  return !f.options?.some((o) => optionRequired(o) && !chosen.includes(optionLabel(o)))
}

/** The ids of required fields left empty, and of checkboxes missing a required box. */
export function missingFields(
  fields: readonly IssueFormField[],
  values: IssueFormValues,
): string[] {
  return fields.filter((f) => f.type !== 'markdown' && !filled(f, values[f.id])).map((f) => f.id)
}

const NO_RESPONSE = '_No response_'

function answer(f: IssueFormField, value: string | string[] | undefined): string {
  const chosen = picked(value)
  if (f.type === 'checkboxes' && f.options?.length)
    return f.options
      .map(optionLabel)
      .map((o) => `- [${chosen.includes(o) ? 'X' : ' '}] ${o}`)
      .join('\n')
  // Leading spaces of a text area are Markdown (an indented block); only blank lines go.
  if (f.type === 'input') return chosen.join('').trim() || NO_RESPONSE
  const text = chosen
    .join(', ')
    .replace(/^(\s*\n)+/, '')
    .trimEnd()
  return text || NO_RESPONSE
}

/** The Markdown description of a filled form: one `###` section per field. */
export function composeIssueBody(
  fields: readonly IssueFormField[],
  values: IssueFormValues,
): string {
  return fields
    .filter((f) => f.type !== 'markdown')
    .map((f) => `### ${f.label.replace(/\s+/g, ' ').trim()}\n\n${answer(f, values[f.id])}`)
    .join('\n\n')
}
