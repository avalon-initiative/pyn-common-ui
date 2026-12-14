# Development

Use Node.js 22 or newer (`.nvmrc` pins the version CI runs) and npm before running the commands
below, and run `make check` before submitting a pull request.

```bash
make install         # npm ci
make storybook       # Storybook on http://localhost:6006
make watch           # rebuild dist/ on change, for a linked app
make check           # lint, format check, type-check, component tests, build, smoke test
make build-storybook # static Storybook build
make help            # everything else
```

Conventions:

- `src/components/` holds only `.vue` files; `src/styles/` holds only
  `.module.scss` (CSS Modules, one per component, bound with `:class`), the
  plain `tokens.css` and `global.css`, and `_mixins.scss` (library-internal,
  pulled in with `@use 'mixins' as m;` and never shipped on its own); `src/stories/` holds `.stories.ts` and the shared `*-data.ts` fixtures they use;
  `src/types/` holds `*.types.ts`; `src/locales/` holds the message files (`en.json`); `src/state/` holds extracted script logic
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

Every text a person reads lives in `src/locales/en.json` and is shown through `t('some.key')`.
`PynSignIn` and `PynAuthLayout` are the worked example: copy what they do.

**How it works.** The library has its own `vue-i18n` instance (messages under their own name space, so
they never clash with an app's). An app that does nothing sees the English texts and needs no setup: no
plugin to install, no warning. Keys are typed from `en.json`, so a wrong one does not compile.

### Moving a component

1. Add the component's texts to `src/locales/en.json` under its own key (see naming below). Keep the words
   as they are.
2. In the script: `import { useT } from '../state/i18n.state'` and `const { t } = useT()`.
3. Replace each text in the template, and in its text attributes (`label`, `title`, `placeholder`,
   `alt`, `aria-label`, ...), with `{{ t('signIn.password.label') }}` or `:aria-label="t('signIn.homeLabel')"`.
4. A prop that sets a text keeps working and wins: `{{ noEmailNote ?? t('signIn.email.noMailNote') }}`.
5. Texts made in `src/state/` follow the pattern below.
6. Delete the component's line from `scripts/texts-todo.txt`. `make lint` fails if a file stays on the
   list with no text left, and fails for any file off the list that still has one. The list only
   shrinks: never add a file to it.
7. Add a story or test for the component as usual; tests see the English text, so they rarely change.

### Naming a key

Keys go by page and part, in camelCase: `signIn.title.register`, `signIn.password.label`,
`branches.empty.title`. The first part is the component or page, then the part of it, then what it is
(`label`, `hint`, `title`, `error`). A text two components share gets the name of what it is, not of a
component (`common.cancel`). Never build a key out of pieces (`'a.' + code`): the check cannot see it, so
write one `t('...')` call per key.

### Placeholders and plurals

Never join pieces of a sentence: other languages put the words in another order. Write one message with a
placeholder and pass the value:

```json
"canonical": "Will be created as: {name}"
```

```ts
t('signIn.username.canonical', { name })
```

A count uses the plural form: the forms are separated by `|` (`none | one | many`, or `one | many`), and a
number as the second argument picks the form and fills `{count}`; with other values too, give them first and the count last (`t(key, { name }, 3)`):

```json
"seconds": "{count} second | {count} seconds"
```

```ts
t('wait.seconds', 5) // 5 seconds
t('wait.seconds', 1) // 1 second
```

`formatWait` in `src/utils/wait.ts` is the one to follow when it moves. Dates and numbers: `const { d, n } = useT()`,
then `d(date, { dateStyle: 'medium' })`, so the language decides the format; do not call `toLocaleString`
with `'en-US'`. `PynSignIn` has no plural or date, so `tests/i18n.test.ts` shows both.

### Text made in `src/state/`

A function that returns text takes `t` as its last argument and calls it with a literal key; it stays pure
and is tested with a fake `t`:

```ts
export function signInErrorMessage(code: string, t: Translate): string {
  return code === 'account_disabled'
    ? t('signIn.errors.accountDisabled')
    : t('signIn.errors.unknown')
}
// in the component:  signInErrorMessage(code, t)
// in the test:       signInErrorMessage('account_disabled', (key) => key) === 'signIn.errors.accountDisabled'
```

Do not read the language inside the function, keep a text in a constant, or build a key from a variable.

### What is not translated

Names people typed (users, repositories, branches), paths, commands, code, file contents, the server's
stored data, and the brand `PYN`. A key that holds only such a value does not belong in `en.json`.
The server's error codes are mapped to messages by code (`signInErrorMessage`); the server's own English
is not shown as it is.

### Trying another language in Storybook

The toolbar has a Language menu. `Español (sample)` loads `SPANISH_SAMPLE` from
`src/stories/locale-data.ts`, which covers the sign-in page only; texts it leaves out stay English.
To try your own language, add it to that file (any key of `en.json` may be left out), register it in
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

### Running the check

`make lint` (part of `make check`) runs it: `npm run lint:js` refuses a text in a template or text
attribute, a key that is not in `en.json`, a key nothing uses, a key built at run time and a malformed
message; `npm run lint:texts` refuses a file on `scripts/texts-todo.txt` that has no text left. The rules
come from `@intlify/eslint-plugin-vue-i18n`, set in `eslint.config.mjs`; `tests/texts-check.test.ts` tests the
check itself. A text in a `<script>` or in `src/state/` is not found by the check: put it in `en.json` as well.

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
