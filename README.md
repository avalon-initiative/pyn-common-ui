<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/avalon-initiative/pyn-common-ui/main/src/assets/logo/pyn-logo-horizontal-dark.svg">
    <img alt="PYN" src="https://raw.githubusercontent.com/avalon-initiative/pyn-common-ui/main/src/assets/logo/pyn-logo-horizontal-light.svg" height="64">
  </picture>
</h1>

[![npm](https://img.shields.io/npm/v/@avalon-initiative/pyn-common-ui)](https://www.npmjs.com/package/@avalon-initiative/pyn-common-ui)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

The Vue 3 component library behind the web app of [PYN](https://github.com/avalon-initiative/pyn), version control that
merges what can be merged and locks what shouldn't be.

- **Presentation only.** Props in, events out: no network calls and no application logic.
- **Themed by tokens.** Light, dark and system themes and font sets come from CSS custom properties; icon packs can be swapped.
- **Accessible.** WCAG 2.2 AA is the target, and every template passes accessibility linting.
- **Typed.** Written in TypeScript and shipped with its type declarations.

## Install

```bash
npm install @avalon-initiative/pyn-common-ui
```

Vue 3.5 or later is a peer dependency.

## Use

Import the stylesheets once, at your app's entry point:

```ts
import '@avalon-initiative/pyn-common-ui/tokens.css' // design tokens
import '@avalon-initiative/pyn-common-ui/fonts.css' // web fonts (optional)
import '@avalon-initiative/pyn-common-ui/global.css' // base page styles
import '@avalon-initiative/pyn-common-ui/style.css' // component styles
```

Then use the components:

```vue
<script setup lang="ts">
import { PynButton } from '@avalon-initiative/pyn-common-ui'
</script>

<template>
  <PynButton label="Create repository" href="/new" />
</template>
```

## Documentation

| Page                               | What it covers                                             |
| ---------------------------------- | ---------------------------------------------------------- |
| [Components](docs/components.md)   | Props, slots and events, grouped by where they are used    |
| [Theming](docs/theming.md)         | Tokens, themes, icon packs, font sets and the logo         |
| [Development](docs/development.md) | Setup, conventions, and working on the library from an app |
| [Releasing](docs/releasing.md)     | How a version is cut and published                         |

Storybook shows every component live: clone the repository, then `make install` and `make storybook`.

## Contributing

Contributions are welcome. Read the
[contributing guide](https://github.com/avalon-initiative/.github/blob/main/CONTRIBUTING.md), pick a
[good first issue](https://github.com/orgs/avalon-initiative/projects/4/views/1) and comment `/claim` to reserve it; only issues
labelled `status: ready` can be claimed. Questions
go to [Discussions](https://github.com/orgs/avalon-initiative/discussions) or [Discord](https://discord.gg/FFDsFw9F4g).

## License

[Apache-2.0](LICENSE). Bundled icons and fonts keep their own licenses, listed in [NOTICE](NOTICE).

If the project helps you, you can [support it on Ko-fi](https://ko-fi.com/pynlab).
