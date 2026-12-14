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
  `src/types/` holds `*.types.ts`; `src/state/` holds extracted script logic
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
