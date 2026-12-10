// Access events carry the server's audit text as detail; each pattern turns one into a phrase.
type Phrase = [RegExp, (m: string[], actor: string) => string]

const PHRASES: Record<string, Phrase[]> = {
  member_added: [
    [/^\S+ added as \S+ \(creator\)$/, () => 'created this repository'],
    [
      /^(\S+) (?:added|registered) as (.+)$/,
      ([, who, role], actor) => (who === actor ? `joined as ${role}` : `added ${who} as ${role}`),
    ],
  ],
  role_changed: [
    [
      /^(\S+): (\S+) -> (\S+)$/,
      ([, who, from, to], actor) =>
        `changed ${who === actor ? 'their own' : `${who}'s`} role from ${from} to ${to}`,
    ],
  ],
  role_permissions_changed: [
    [
      /^(\S+): added \[(.*)\], removed \[(.*)\]$/,
      ([, role, added, removed]) => {
        const changes = [added && `added ${added}`, removed && `removed ${removed}`]
        return `changed the ${role} role's permissions: ${changes.filter(Boolean).join('; ')}`
      },
    ],
  ],
  team_access_set: [
    [/^team (\S+) added as (\S+)$/, ([, team, role]) => `gave team ${team} ${role} access`],
    [
      /^team (\S+): (\S+) -> (\S+)$/,
      ([, team, from, to]) => `changed team ${team}'s access from ${from} to ${to}`,
    ],
  ],
  team_access_removed: [
    [
      /^team (\S+) removed \(was (\S+)\)$/,
      ([, team, role]) => `removed team ${team}'s ${role} access`,
    ],
    [
      /^team (\S+) removed with the team \(was (\S+)\)$/,
      ([, team, role]) => `deleted team ${team}, which had ${role} access`,
    ],
  ],
  base_role_changed: [
    [
      /^base role: none -> (\S+) \(organization default\)$/,
      ([, role]) => `set the base role to ${role}, the organization default`,
    ],
    [
      /^base role: (\S+) -> (\S+)$/,
      ([, from, to]) => `changed the base role from ${from} to ${to}`,
    ],
  ],
  repo_created: [
    [/^forked (\S+) to /, ([, source]) => `forked ${source}`],
    [/^created /, () => 'created this repository'],
  ],
}

export const isAccessPhrased = (action: string) => action in PHRASES

/** The detail as a verb phrase, or undefined when the action or text is not a known one. */
export function detailPhrase(action: string, detail: string, actor: string): string | undefined {
  for (const [pattern, phrase] of PHRASES[action] ?? []) {
    const m = pattern.exec(detail)
    if (m) return phrase([...m], actor)
  }
  return undefined
}
