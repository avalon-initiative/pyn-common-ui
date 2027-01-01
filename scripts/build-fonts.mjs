// Writes fonts.css, the latin and extra woff2 files and the licences of the bundled font sets into <out> (default dist).
// The families come from the @fontsource-variable packages (SIL OFL 1.1) in node_modules.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv[2] ?? 'dist'
const faces = [
  ['geist', 'Geist Variable'],
  ['geist-mono', 'Geist Mono Variable'],
  ['pixelify-sans', 'Pixelify Sans Variable'],
]

mkdirSync(join(out, 'fonts'), { recursive: true })
let css =
  '/* Bundled font faces (latin and extra subsets, SIL OFL 1.1); see NOTICE. Import once per app. */\n'
for (const [pkg, family] of faces) {
  const dir = `node_modules/@fontsource-variable/${pkg}`
  copyFileSync(`${dir}/LICENSE`, join(out, 'fonts', `LICENSE-${pkg}.txt`))
  const blocks = readFileSync(`${dir}/wght.css`, 'utf8').match(/@font-face \{[^}]*\}/g)
  // extra holds the arrows and symbols that latin leaves out; not every package has one.
  for (const subset of ['latin', 'extra']) {
    const file = `${pkg}-${subset}-wght-normal.woff2`
    const block = blocks.find((b) => b.includes(`url(./files/${file})`))
    if (!block) {
      if (subset === 'latin') throw new Error(`${pkg}: wght.css has no face for ${file}`)
      continue
    }
    copyFileSync(`${dir}/files/${file}`, join(out, 'fonts', file))
    const weight = block.match(/font-weight: ([\d ]+);/)[1]
    const range = block.match(/unicode-range: ([^;]+);/)[1]
    css += `@font-face {
  font-family: '${family}';
  font-style: normal;
  font-display: swap;
  font-weight: ${weight};
  src: url(./fonts/${file}) format('woff2-variations');
  unicode-range: ${range};
}
`
  }
}
writeFileSync(join(out, 'fonts.css'), css)
