# Development

Use Node.js 22 or newer (`.nvmrc` pins the version CI runs) and npm before running the commands
below, and run `make check` before submitting a pull request.

```bash
make install         # npm ci
make storybook       # Storybook on http://localhost:6006
make watch           # rebuild dist/ on change, for a linked app
make check           # lint, format check, type-check, component tests, build, smoke test, accessibility check
make build-storybook # static Storybook build
make help            # everything else
```

`make a11y` builds Storybook and runs axe (WCAG 2.0 to 2.2, levels A and AA) on every story in light and dark; any violation
fails it. Run `npx playwright install chromium` once for the browser. A violation that cannot be fixed in the library is
listed with a reason in `scripts/a11y-exceptions.json` (per story and axe rule); `node scripts/a11y.mjs <story-id-prefix>`
checks a part. A new story must pass or carry an entry. On a pull request the check runs as four jobs, each taking a
quarter of the stories (`--shard i/n`).

Conventions:

- `src/components/` holds only `.vue` files; `src/styles/` holds only
  `.module.scss` (CSS Modules, one per component, bound with `:class`), the
  plain `tokens.css` and `global.css`, and `_mixins.scss` (library-internal,
  pulled in with `@use 'mixins' as m;` and never shipped on its own); `src/stories/` holds `.stories.ts` and the shared `*-data.ts` fixtures they use;
  `src/types/` holds `*.types.ts`; `src/locales/en/` holds the message files, one per component or page; `src/state/` holds extracted script logic
  that is not markup; `src/utils/` holds pure helpers; `src/assets/logo/` holds the logo SVGs.
- Components are named `Pyn<Name>`.
- No `<style>` blocks in `.vue` files (lint enforces it) and `<script setup>`
  stays glue-only.
- `make lint` fails on any warning: ESLint (with `eslint-plugin-vuejs-accessibility`'s
  recommended rules) for scripts and templates, Stylelint (`stylelint-config-standard-scss`)
  for styles. Raw colours (hex, named, `rgb()`/`hsl()` and the like) are allowed only in
  `tokens.css`; everything else uses `--pyn-*` tokens. A rule is disabled per line only
  where the markup is already correct, with the reason after `--`.
- Icons are Lucide (ISC), drawn by `PynIcon` as 24x24 strokes using `currentColor`; see
  [Theming](theming.md). Components never import Lucide directly.
- Responsive behavior lives in each component's own stylesheet. Never fork a
  component into a mobile variant. Three layout pitfalls to check for on any
  row or column layout: a wrapping flex row whose text column is `flex: 1`
  (zero basis) never wraps its siblings and instead shrinks the text to an
  ellipsis, so give it a minimum basis (`flex: 1 1 8rem`); a column layout with
  `align-items: flex-start` sizes each child to its longest unbreakable word,
  so use `stretch`; and message bodies need `overflow-wrap: anywhere`
  (`break-word` does not reduce min-content width).
- Every component has a story and a render test in `tests/ui-components.test.ts`.
- Every text a person reads comes from `src/locales/en.json`, never from a template (see
  [Texts and translations](#texts-and-translations)); `make lint` refuses the rest.

## Texts and translations

Every text a person reads lives in a message file under `src/locales/en/` and is shown through `t('some.key')`.
`PynSignIn` and `PynAuthLayout` are the worked example; `PynAccountPendingDeletion` is a second one, with a name in
bold and a date inside a sentence. Copy what they do.

**How it works.** The library has its own `vue-i18n` instance, created on the first text shown (an app that shows no
moved component never loads it), and never installed in the app, so it cannot clash with the app's messages. An app
that does nothing sees the English texts and needs no setup: no plugin, no warning. Keys are typed from the message
files, so a wrong one does not compile, also in an app.

### Where a message goes

One small file per component or page: `src/locales/en/<name>.json`, such as `signIn.json` or
`accountPendingDeletion.json`. The file name, in camelCase, is the first part of every key in it, so the file holds
`{ "title": { "signIn": "Sign in" } }` and the key is `signIn.title.signIn`. Nobody edits a file that another
component owns, so two people never conflict. The build puts the files together into `src/locales/en.json` (not
committed: `npm run locales`, run by lint, typecheck, build and the dev server) and into the
`locales/en.json` that apps and translators get. A text two components share goes in a file named for what it is
(`common.json`: `common.cancel`).

### Moving a component

1. Create `src/locales/en/<name>.json` with the component's texts. Keep the words as they are.
2. In the script: `import { useT } from '../state/i18n.state'` and `const { t } = useT()`.
3. Replace each text in the template, and in every attribute whose name ends in a word for text (`label`,
   `title`, `placeholder`, `alt`, `description`, `heading`, `help`, `hint`, `caption`, `message`, `confirm-label`,
   `aria-label`, ...), with `{{ t('signIn.password.label') }}` or `:aria-label="t('signIn.homeLabel')"`. Texts in
   prop defaults (`withDefaults(..., { label: 'Dismiss' })`) go the same way: leave the prop unset and show
   `label ?? t('x.label')`.
4. A prop that sets a text keeps working and wins: `{{ noEmailNote ?? t('signIn.email.noMailNote') }}`.
5. Delete the `/* eslint-disable pyn-texts/no-raw-text */` line at the top of the component's script. Lint fails
   when the line stays and the component has no text left, and fails for a component without it that still has text.
6. Add a story or test for the component as usual; tests see the English text, so they rarely change.

Call `t` in the template or in a `computed`, never once in `setup` (`const title = t('a.b')` would not follow a
language change). A text may be one sentence with a symbol or the name PYN (`·`, `/`, `×`, `✓`, PYN stay as they are).

### Naming a key

Keys go by page and part, in camelCase: `signIn.title.register`, `signIn.password.label`,
`branches.empty.title`. The first part is the file name (the component or page), then the part of it, then what it
is (`label`, `hint`, `title`, `error`). Never build a key out of pieces (`'a.' + code`): the check cannot see it,
so write one `t('...')` call per key. Labels chosen by a code are not kept in a map of texts; write a function in
`src/state/` with one `t('...')` per case (see below).

### Placeholders, escapes and plurals

Never join pieces of a sentence: other languages put the words in another order. Write one message with a
placeholder and pass the value:

```json
"canonical": "Will be created as: {name}"
```

```ts
t('signIn.username.canonical', { name })
```

The characters `{ } @ | $ <` mean something in a message. To show one, write it as a literal inside braces: `{'@'}`,
`{'{'}`, `{'}'}`, `{'|'}`, `{'$'}`, `{'<'}`; `make lint` refuses a malformed message.

A count uses the plural form: the forms are separated by `|` (`none | one | many`, or `one | many`), and a
number as the second argument picks the form and fills `{count}`; with other values too, give them first and the
count last (`t(key, { name }, 3)`):

```json
"seconds": "{count} second | {count} seconds"
```

```ts
t('wait.seconds', 5) // 5 seconds
t('wait.seconds', 1) // 1 second
```

A language with more than two forms needs its rule: `setPynPluralRule('ru', (choice, choices) => index)`.

### Markup inside a sentence

Keep the sentence one message and mark the parts with slots named after the placeholders. `PynI18nT` takes the key
and the slots; import it as `I18nT` so that the check sees the key:

```json
"account": "Account {user}."
```

```vue
<I18nT keypath="accountPendingDeletion.account">
  <template #user><strong>{{ user }}</strong></template>
</I18nT>
```

A translation may move the name anywhere in the sentence. `PynI18nT` is bound to the library's own instance, which
the app's `<i18n-t>` is not. `tag` wraps the result in an element.

### Dates and numbers

Use the helpers in `src/utils/datetime.ts` (`formatDate`, `formatDateTime`), never `toLocaleString` with `'en-US'`
and never `d()` in a component. They keep today's English form (`Jun 09 2026 14:05`) and follow the language in
use; another language gets its own order and month names. Numbers: `const { n } = useT()`, then `n(value)`.
`tests/i18n.test.ts` shows plurals, dates and a sentence with a name in bold.

### Text made in `src/state/`

A function that returns text takes `t` as its last argument, optional (it falls back to the library's own
translate, so the function never breaks a caller that passes none), and calls it with a literal key; it stays pure
and is tested with a fake `t`. Any exported function that gets a `t` later does the same:

```ts
export function signInErrorMessage(code: string, t: Translate = translate): string {
  return code === 'account_disabled'
    ? t('signIn.errors.accountDisabled')
    : t('signIn.errors.unknown')
}
// in the component:  signInErrorMessage(code, t)
// in the test:       signInErrorMessage('account_disabled', (key) => key) === 'signIn.errors.accountDisabled'
```

Do not read the language inside the function, keep a text in a constant, or build a key from a variable. The
`translate` import is `import { translate } from './i18n.state'`.

### Heading case

Page and section headings are in title case: "Coding Agents", "Personal Access Tokens", "Delete This Repository". Everything else stays in sentence case: field labels, buttons, menu entries, notices and messages.

- Capitalize the first and last word and every word of four letters or more, verbs such as "Is" and "Be" included.
- Keep these lowercase unless first or last: the articles a, an, the; the conjunctions and, but, or, nor, for, so, yet; and prepositions of three letters or fewer (at, by, in, of, on, to, via, per, as). "Up" is lowercase except as a verb particle ("Set Up an Authenticator App").
- Capitalize both parts of a hyphenated word ("Two-Step Verification") and both sides of a slash ("Branches/Tags"). Words that are already capitalized, such as PYN and SSH, stay as they are.
- Dialog, empty-state, notice and status titles stay in sentence case: they read as messages ("New announcement", "No results found").
- A heading that shows a count puts the count last: "Locks That Would Be Released (2)".
- A heading that holds a variable keeps the rule for the text around it ("Storage in {name}").
- A heading a page passes in as a prop follows the same rule in the app that passes it. A text used both as a heading and as a button or link (such as "Sign in") has its own key for the heading.

### What is not translated

Names people typed (users, repositories, branches), paths, commands, code, file contents, the server's
stored data, and the brand PYN (a literal in the template is allowed). A key that holds only such a value does not
belong in a message file. The server's error codes are mapped to messages by code (`signInErrorMessage`); the
server's own English is not shown as it is.

### Trying another language in Storybook

The toolbar has a Language menu. `Español (sample)` loads `SPANISH_SAMPLE` from
`src/stories/locale-data.ts`, which covers the sign-in page and the pending-deletion screen; texts it leaves out
stay English. To try your own language, add it to that file (any key may be left out), register it in
`.storybook/preview.ts` and add an item to the menu.

### What an app does

```ts
import { addPynMessages, followPynLocale } from '@avalon-initiative/pyn-common-ui'

followPynLocale(() => i18n.global.locale.value) // follow the app's own language, now and later
addPynMessages('es', es) // add a language
addPynMessages('en', { signIn: { title: { signIn: 'Log in' } } }) // replace a single text
```

`setPynLocale('es')` switches by hand. Messages the app does not give fall back to English without a
warning. The base file for translators is `@avalon-initiative/pyn-common-ui/locales/en.json`.

Two things to know:

- The library's messages are compiled in the browser. An app built with vue-i18n's `dropMessageCompiler`
  (or aliased to the runtime-only build) loses the placeholders in the library's texts; keep the compiler.
- There is one instance for the whole process. With server rendering, a language set while rendering one request is
  still set for the next: set it at the start of every request, or render in one language per process.

### What the check cannot see

`make lint` (part of `make check`) runs `pyn-texts/no-raw-text` (`scripts/texts-rule.mjs`) on every component:
text in a template, a text in a mustache, `v-text` or a bound attribute (also in a conditional, `??`, `||` or a
template literal) and a text default of a prop, for every attribute or prop whose name ends in `label`, `title`,
`placeholder`, `alt`, `description`, `heading`, `help`, `hint`, `text`, `caption`, `message`, `tooltip`, `summary` or
`legend`. The plugin rules refuse a key that is not in the message files, a key nothing uses, a key built at run
time and a malformed message. A component not moved yet starts with `/* eslint-disable pyn-texts/no-raw-text */`;
unused disable comments are an error. `tests/texts-check.test.ts` tests the check itself.

It does not see: texts in `<script>` or `src/state/` (constants, maps, error strings), props whose name does not
end in a text word, texts in a render function or `.ts` file, texts a function returns, and the app's own props. Put
those in the message files as well.

### Build tools for apps

The package ships the two scripts its own build uses, so an app keeps no copy. They are build tools, not part of the
runtime, and live under `tools/`:

- `@avalon-initiative/pyn-common-ui/tools/texts-rule.mjs`: the ESLint plugin `pynTexts` and `RAW_TEXT_RULE`
  (`pyn-texts/no-raw-text`); register it as a plugin named `pyn-texts` and turn the rule on.
- `@avalon-initiative/pyn-common-ui/tools/locales.mjs`: `mergeLocales(root)` and `writeLocales(root)` put an app's
  `src/locales/en/<name>.json` files together into `src/locales/en.json`; run the file with `node` to do it for the
  current folder.

## Working on the library from an app (dev link)

For day-to-day work, link the checkout into the app instead of releasing:

```bash
# in pyn-common-ui
make watch                                  # builds dist/, then rebuilds on every change
npm link                                    # once

# in the app (pyn-web)
npm link @avalon-initiative/pyn-common-ui
```

The app's Vite config needs `resolve: { dedupe: ['vue'] }` so the linked copy
and the app share one `vue`. Run `npm install` in the app (or
`npm unlink @avalon-initiative/pyn-common-ui && npm install`) to go back to
the published version; never commit a linked dependency. Component work that
needs no app belongs in Storybook (`make storybook`).

## Trying a packed build in an app

```bash
make pack                                   # produces avalon-initiative-pyn-common-ui-<version>.tgz
cd ../your-app && npm install ../pyn-common-ui/avalon-initiative-pyn-common-ui-<version>.tgz
```

Restore the app's dependency to the published version before merging.

## Installing from GitHub Packages

Every version is also on GitHub Packages, which requires a token with `read:packages` even for public packages. Map the scope
in `.npmrc`, and remove the mapping to install from npm again:

```ini
@avalon-initiative:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```
