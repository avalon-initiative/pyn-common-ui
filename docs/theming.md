# Theming

## Tokens and themes

Colors, spacing and radii come from the `--pyn-*` tokens in `tokens.css` (dark by default, light by OS preference or
`data-theme`); components never hardcode a color. A list's search and filters sit `--pyn-toolbar-gap` above the list.

The app wires theme handling to its own control: `themeChoices`, `loadTheme()`, `saveTheme(choice)` and `applyTheme(choice)`
(`system` removes the `data-theme` pin so the OS preference decides).

## Icons and fonts

`PynIcon` (`name` in, SVG out) is the only icon wrapper. Every existing name maps to the nearest Lucide icon from `@lucide/icons`, bundled tree-shaken (only the icons in `src/utils/icons.ts` ship; `lock-open` is also available). `PynLockIcon` stays a local glyph because its lock states are not a Lucide icon.

An icon pack is a name-to-SVG map that wins over the bundled set; a name missing from the pack falls back to Lucide, and a name in neither draws an empty SVG. A value is SVG inner markup (a string), Lucide-style element nodes (`[['path', { d }]]`) or a Lucide icon object. Only shapes (`path`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `rect`, `g`, `title`) with geometry and paint attributes are drawn; styles, classes, ids, links, handlers and `url()` values are dropped. A host provides it once:

```ts
import { PYN_ICON_PACK } from '@avalon-initiative/pyn-common-ui'
app.provide(PYN_ICON_PACK, { repo: '<rect x="4" y="4" width="16" height="16" rx="3" />' })
```

Font sets are tokens: `--pyn-font` (body), `--pyn-font-display` (h1 to h3 and the top bar brand) and `--pyn-font-mono` (code). The library defines the sets; the web host chooses one from its own configuration and sets `data-pyn-font-set="<id>"` (or the class `pyn-font-set-<id>`) on `<html>`, or on any element to scope it. With no attribute the Default set applies.

| Set       | Body         | Display       | Code              |
| --------- | ------------ | ------------- | ----------------- |
| `default` | Geist        | Geist         | Geist Mono        |
| `arcade`  | Geist        | Pixelify Sans | Geist Mono        |
| `system`  | system stack | system stack  | system mono stack |

The faces ship in the package as `fonts.css` (latin and extra subsets, variable woff2 in `fonts/`, about 96 KB in all, fetched only when a set uses a face). Import it once next to `tokens.css`: `import '@avalon-initiative/pyn-common-ui/fonts.css'`; the files are served from the host's own origin, with no CDN request. The system set downloads nothing. A host can instead bring its own faces: skip `fonts.css`, declare its own `@font-face` rules and set the three tokens (for example on `:root` or in its own `[data-pyn-font-set='mine']` block). The library does not read configuration; selecting a set is the host's job. `fontSets` lists the shipped ids and labels for a settings screen.

Licences are listed in `NOTICE`: Lucide is ISC; Geist, Geist Mono and Pixelify Sans are SIL OFL 1.1 (licence texts in `fonts/LICENSE-*.txt`). Storybook has a Font set toolbar item and `Foundations/Font sets` stories; `Shell/PynIcon` has a pack-override story.

## Logo

`PynLogo` draws the PYN logo: `variant` is `mark` (default), `full` (mark and wordmark, `layout`
`horizontal` or `stacked`) or `icon` (the simplified mark on a navy tile); `size` is the height (a
number of pixels or a CSS length); `compact` swaps in the simplified mark and drops the wordmark,
for favicon and header sizes. The full logo follows the theme (`data-theme`, else the OS); `tone`
pins it to a `light` or `dark` background. It is announced as "PYN" unless `decorative` hides it.

The images are the SVG files in `src/assets/logo/`, inlined into the bundle as data URLs and also
shipped as plain files for favicons and READMEs, for example
`@avalon-initiative/pyn-common-ui/logo/pyn-icon.svg`:

| File                                                          | Use                                          |
| ------------------------------------------------------------- | -------------------------------------------- |
| `pyn-mark.svg`                                                | the mark                                     |
| `pyn-mark-small.svg`                                          | simplified mark for small sizes              |
| `pyn-icon.svg`                                                | simplified mark on a tile: favicon, app icon |
| `pyn-logo-horizontal-light.svg`, `pyn-logo-stacked-light.svg` | mark and wordmark on light backgrounds       |
| `pyn-logo-horizontal-dark.svg`, `pyn-logo-stacked-dark.svg`   | mark and wordmark on dark backgrounds        |

Replacing a file under the same name updates the component and the shipped file together.
