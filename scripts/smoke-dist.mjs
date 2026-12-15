// Smoke test for the built package: imports dist/ the way a consumer would,
// checks every name exported from src/index.ts resolves, renders a component
// to HTML, and confirms every path in package.json's exports exists.
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import ts from 'typescript'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const built = await import(new URL('../dist/index.js', import.meta.url))

const source = readFileSync('src/index.ts', 'utf8')
const expected = [...source.matchAll(/export \{ default as (\w+) \}/g)].map((m) => m[1])
if (expected.length === 0) throw new Error('found no component exports in src/index.ts')
const missing = expected.filter((name) => !(name in built))
if (missing.length > 0) throw new Error(`missing from dist: ${missing.join(', ')}`)

// Functions and constants exported from src/index.ts must resolve too.
const helpers = [...source.matchAll(/^export \{([^}]+)\} from/gm)]
  .flatMap((m) => m[1].split(',').map((n) => n.trim()))
  .filter((n) => n && !n.startsWith('default as'))
const absentHelpers = helpers.filter((name) => !(name in built))
if (absentHelpers.length > 0) throw new Error(`missing from dist: ${absentHelpers.join(', ')}`)
if (built.formatWait(90) !== '2 minutes') throw new Error('formatWait did not run from dist')

const html = await renderToString(
  createSSRApp({ render: () => h(built.PynButton, { label: 'Smoke' }) }),
)
if (!html.includes('Smoke')) throw new Error(`PynButton did not render its label: ${html}`)

const notFound = await renderToString(
  createSSRApp({ render: () => h(built.PynRepoNotFound, { slug: 'a/b' }) }),
)
if (!notFound.includes('Repository not found'))
  throw new Error(`PynRepoNotFound did not render: ${notFound}`)
if (built.matchRepos(['a/b', 'c/d'], 'c')[0] !== 'c/d')
  throw new Error('matchRepos did not run from dist')

const side = await renderToString(
  createSSRApp({
    render: () =>
      h(built.PynSideNav, {
        account: 'alice',
        items: built.mainNav,
        current: 'home',
        repos: [{ owner: 'alice', name: 'game' }],
      }),
  }),
)
if (!side.includes('alice/game')) throw new Error(`PynSideNav did not render: ${side}`)
const orgHeader = await renderToString(
  createSSRApp({
    render: () =>
      h(built.PynOrgHeader, { name: 'studio', createdAt: '2026-09-02T08:00:00Z', role: 'owner' }),
  }),
)
if (!orgHeader.includes('studio')) throw new Error(`PynOrgHeader did not render: ${orgHeader}`)
if (built.repoTabs(['read'], false).length !== 3) throw new Error('repoTabs did not run from dist')
const viewHeader = await renderToString(
  createSSRApp({
    render: () =>
      h(
        built.PynViewHeader,
        { title: 'Repositories' },
        {
          default: () =>
            h(built.PynViewAction, { href: '/_/new', primary: true }, { default: () => 'New' }),
        },
      ),
  }),
)
if (!viewHeader.includes('Repositories') || !viewHeader.includes('href="/_/new"'))
  throw new Error(`PynViewHeader did not render: ${viewHeader}`)
for (const name of ['PynViewError', 'PynViewGroup', 'PynViewStack', 'PynViewSummary']) {
  if (!built[name]) throw new Error(`${name} is not exported from dist`)
}

const tree = await renderToString(
  createSSRApp({
    render: () =>
      h(built.PynTree, {
        owner: 'a',
        name: 'b',
        entries: [{ kind: 'file', name: 'x.ts', path: 'src/x.ts', mode: 'shared' }],
      }),
  }),
)
if (!tree.includes('/a/b/blob/src/x.ts')) throw new Error(`PynTree did not render: ${tree}`)
// renderMarkdown needs a DOM (DOMPurify), so node only checks the code highlighter.
if (!built.highlight('const a = 1', 'javascript').includes('hljs-keyword'))
  throw new Error('highlight did not run from dist')
if (built.parseLineHash('#L3-L1').start !== 1)
  throw new Error('parseLineHash did not run from dist')
const code = await renderToString(
  createSSRApp({ render: () => h(built.PynCodeView, { text: 'a\nb', language: null }) }),
)
if (!code.includes('id="L2"')) throw new Error(`PynCodeView did not render: ${code}`)

const members = await renderToString(
  createSSRApp({
    render: () =>
      h(built.PynMembers, {
        grantees: built.teamGrantees('studio', [
          { slug: 'artists', name: 'Artists', description: '', role: 'writer' },
        ]),
        roles: ['reader'],
        kind: 'team',
      }),
  }),
)
if (!members.includes('/studio/-/teams/artists'))
  throw new Error(`PynMembers did not render: ${members}`)
const locks = await renderToString(
  createSSRApp({ render: () => h(built.PynMyLocks, { locks: [] }) }),
)
if (!locks.includes('You hold no locks')) throw new Error(`PynMyLocks did not render: ${locks}`)
if (built.parseLockLimit('7') !== 7) throw new Error('parseLockLimit did not run from dist')
const teamList = await renderToString(
  createSSRApp({
    render: () =>
      h(built.PynTeamList, {
        org: 'studio',
        teams: [
          {
            slug: 'qa',
            name: 'qa',
            description: '',
            created_at: '2026-09-12T14:30:00Z',
            members: [],
            repos: [],
          },
        ],
      }),
  }),
)
if (!teamList.includes('/studio/-/teams/qa'))
  throw new Error(`PynTeamList did not render: ${teamList}`)
const orgList = await renderToString(
  createSSRApp({ render: () => h(built.PynOrgList, { orgs: [] }) }),
)
if (!orgList.includes('not in any organization'))
  throw new Error(`PynOrgList did not render: ${orgList}`)
if (built.ruleSubjects('role', 'deny', [], []).join() !== 'member')
  throw new Error('ruleSubjects did not run from dist')
const signIn = await renderToString(
  createSSRApp({ render: () => h(built.PynSignIn, { registration: 'closed' }) }),
)
if (!signIn.includes('Sign in')) throw new Error(`PynSignIn did not render: ${signIn}`)
const keys = await renderToString(createSSRApp({ render: () => h(built.PynKeys, { keys: [] }) }))
if (!keys.includes('No keys yet')) throw new Error(`PynKeys did not render: ${keys}`)
const accounts = await renderToString(
  createSSRApp({ render: () => h(built.PynAccounts, { accounts: [], status: '', self: 'root' }) }),
)
if (!accounts.includes('No accounts match'))
  throw new Error(`PynAccounts did not render: ${accounts}`)
if (built.accountActions({ user: 'a', status: 'disabled' }, 'b').join() !== 'enable,delete')
  throw new Error('accountActions did not run from dist')

// The minifier rewrites light-dark() into variables only a processed color-scheme defines.
if (readFileSync('dist/style.css', 'utf8').includes('--lightningcss-'))
  throw new Error('dist/style.css depends on light-dark(); use a token from tokens.css')

const fontsCss = readFileSync('dist/fonts.css', 'utf8')
for (const family of ['Geist Variable', 'Geist Mono Variable', 'Pixelify Sans Variable']) {
  if (!fontsCss.includes(`font-family: '${family}'`)) throw new Error(`fonts.css lacks ${family}`)
}
for (const [, file] of fontsCss.matchAll(/url\(\.\/(fonts\/[^)]+)\)/g)) {
  if (!existsSync(`dist/${file}`)) throw new Error(`fonts.css points at missing ${file}`)
}
const lock = await renderToString(
  createSSRApp({ render: () => h(built.PynIcon, { name: 'lock-open' }) }),
)
if (!lock.includes('<path')) throw new Error(`PynIcon did not draw a Lucide icon: ${lock}`)

const logo = await renderToString(
  createSSRApp({ render: () => h(built.PynLogo, { variant: 'full' }) }),
)
if (!logo.includes('aria-label="PYN"') || !logo.includes('src="data:image/svg+xml'))
  throw new Error(`PynLogo did not render inlined SVGs: ${logo}`)

const open = await renderToString(
  createSSRApp({ render: () => h(built.PynSignIn, { registration: 'open' }) }),
)
if (!open.includes('Create an account') || open.includes('signIn.'))
  throw new Error(`PynSignIn did not render its English texts: ${open}`)
built.addPynMessages('en', { signIn: { title: { signIn: 'Log in' } } })
const renamed = await renderToString(
  createSSRApp({ render: () => h(built.PynSignIn, { registration: 'open' }) }),
)
if (!renamed.includes('Log in')) throw new Error('addPynMessages did not replace a text')
built.addPynMessages('en', { signIn: { title: { signIn: 'Sign in' } } })

// A consumer with skipLibCheck must still get an error for a key that does not exist.
const consumerDir = mkdtempSync(join(tmpdir(), 'pyn-consumer-'))
const consumerFile = join(consumerDir, 'consumer.ts')
const typeErrors = (source) => {
  writeFileSync(consumerFile, source)
  const program = ts.createProgram([consumerFile], {
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    types: [],
  })
  return ts.getPreEmitDiagnostics(program).filter((d) => d.file?.fileName === consumerFile)
}
const typesEntry = JSON.stringify(resolve('dist/types/types/i18n.types'))
if (
  typeErrors(
    `import type { MessageKey } from ${typesEntry}\nexport const k: MessageKey = 'signIn.title.signIn'\n`,
  ).length > 0
)
  throw new Error('a valid message key does not compile for a consumer')
if (
  typeErrors(
    `import type { MessageKey } from ${typesEntry}\nexport const k: MessageKey = 'signIn.nope'\n`,
  ).length === 0
)
  throw new Error('a wrong message key compiles for a consumer: the keys are not shipped')
rmSync(consumerDir, { recursive: true, force: true })

// The oldest vue the package allows must compile its types with skipLibCheck off: they may not name vue-i18n.
const oldest = String(pkg.peerDependencies.vue).replace(/^[^\d]*/, '')
const old = mkdtempSync(join(tmpdir(), 'pyn-oldest-'))
const run = (cmd, args) => execFileSync(cmd, args, { cwd: old, stdio: 'pipe' })
const deps = Object.fromEntries(
  Object.entries(pkg.dependencies).filter(([name]) => name !== 'vue-i18n'),
)
writeFileSync(
  join(old, 'package.json'),
  JSON.stringify({ private: true, dependencies: { ...deps, vue: oldest } }),
)
run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts'])
const installed = join(old, 'node_modules', pkg.name)
mkdirSync(installed, { recursive: true })
cpSync('dist', join(installed, 'dist'), { recursive: true })
writeFileSync(
  join(installed, 'package.json'),
  JSON.stringify({ name: pkg.name, ...pkg, scripts: {} }),
)
const oldFile = join(old, 'consumer.ts')
writeFileSync(
  oldFile,
  `import { addPynMessages, setPynPluralRule, formatNumber } from '${pkg.name}'\nexport { addPynMessages, setPynPluralRule, formatNumber }\n`,
)
const oldProgram = ts.createProgram([oldFile], {
  strict: true,
  skipLibCheck: false,
  noEmit: true,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2022,
  types: [],
})
const oldErrors = ts.getPreEmitDiagnostics(oldProgram)
if (oldErrors.length > 0)
  throw new Error(
    `types do not compile with vue ${oldest} and skipLibCheck off: ` +
      oldErrors
        .map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '))
        .slice(0, 5)
        .join('; '),
  )
rmSync(old, { recursive: true, force: true })

// The build tools ride in the package under their own path.
const packed = JSON.parse(
  execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts']),
)[0]
for (const file of ['scripts/locales.mjs', 'scripts/texts-rule.mjs'])
  if (!packed.files.some((f) => f.path === file)) throw new Error(`${file} is not in the package`)

const targets = Object.values(pkg.exports).flatMap((v) =>
  typeof v === 'string' ? [v] : Object.values(v),
)
const absent = targets.filter((t) => !existsSync(t))
if (absent.length > 0)
  throw new Error(`package.json exports point at missing files: ${absent.join(', ')}`)

console.log(
  `smoke: ${expected.length} components and ${helpers.length} helpers exported, render ok, ${targets.length} export paths present`,
)
