import type { VueWrapper } from '@vue/test-utils'

type Wrapper = Pick<VueWrapper, 'findAll' | 'find'>

/** Opens the list under the button with this text, unless it is open. */
export async function openList(w: Wrapper, button: string) {
  const open = w.findAll('button').find((b) => b.text().startsWith(button))!
  if (open.attributes('aria-expanded') !== 'true') await open.trigger('click')
}

/** Toggles an option of the open list by its name. */
export async function toggleOption(w: Wrapper, name: string) {
  const option = w.findAll('[role=option]').find((o) => o.text().startsWith(name))!
  await option.trigger('click')
}

export async function chooseRepo(w: Wrapper, name: string) {
  await openList(w, 'Select repositories')
  await toggleOption(w, name)
}

export async function addPermission(w: Wrapper, label: string, level?: string) {
  await openList(w, 'Add permissions')
  await toggleOption(w, label)
  if (level) await w.find(`select[aria-label="Access level for ${label}"]`).setValue(level)
}
