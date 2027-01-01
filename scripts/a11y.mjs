// Runs axe (WCAG 2 A and AA, 2.1, 2.2) on every story of the static Storybook build (npm run build-storybook) in light and dark.
// Exits 1 on any violation not listed in scripts/a11y-exceptions.json (story, rule, reason; rule "*" skips the story). Needs a Playwright Chromium (npx playwright install chromium).
// Usage: node scripts/a11y.mjs [--shard i/n] [story-id-prefix ...]
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const siteDir = path.join(root, 'storybook-static')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const WORKERS = Math.min(os.availableParallelism(), 8)
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

if (!existsSync(path.join(siteDir, 'index.json'))) {
  console.error('No Storybook build; run npm run build-storybook first.')
  process.exit(1)
}
const exceptions = JSON.parse(readFileSync(path.join(root, 'scripts/a11y-exceptions.json'), 'utf8'))
const allowed = new Set(exceptions.map((e) => `${e.story}|${e.rule}`))
const skipped = new Set(exceptions.filter((e) => e.rule === '*').map((e) => e.story))

const args = process.argv.slice(2)
let shard = 1
let shards = 1
const flag = args.indexOf('--shard')
if (flag !== -1) {
  const [, value = ''] = args.splice(flag, 2)
  ;[shard, shards] = /^\d+\/\d+$/.test(value) ? value.split('/').map(Number) : [0, 0]
  if (shard < 1 || shard > shards) {
    console.error(`Bad --shard "${value}"; expected i/n with 1 <= i <= n.`)
    process.exit(1)
  }
}
const prefixes = args
const index = JSON.parse(readFileSync(path.join(siteDir, 'index.json'), 'utf8'))
const all = Object.values(index.entries)
  .filter((e) => e.type === 'story')
  .map((e) => e.id)
  .sort()
// Every n-th story of the sorted list, so the shards together cover each story once.
const mine = new Set(all.filter((_, i) => i % shards === shard - 1))
const stories = [...mine].filter(
  (id) => !skipped.has(id) && (!prefixes.length || prefixes.some((p) => id.startsWith(p))),
)

const first = stories[0]
const server = createServer((req, res) => {
  const file = path.join(siteDir, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!file.startsWith(siteDir) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`

let failures = 0
let checked = 0
const used = new Set()
const inflight = new Map()
if (process.env.A11Y_DEBUG)
  setInterval(() => console.error('inflight', [...inflight.values()]), 20000).unref()

// One page per worker; stories are switched through the Storybook channel instead of reloading.
async function worker(browser) {
  const context = await browser.newContext({ colorScheme: 'light', reducedMotion: 'reduce' })
  let page
  const setup = async () => {
    await page?.close().catch(() => {})
    page = await context.newPage()
    await page.goto(`${origin}/iframe.html?id=${first}&viewMode=story`, { waitUntil: 'load' })
    await page.waitForSelector('body.sb-show-main', { timeout: 30000 })
    await page.evaluate(install)
  }
  const install = () => {
    const channel = window.__STORYBOOK_PREVIEW__.channel
    window.__pynRender = (id, theme) =>
      new Promise((resolve) => {
        const finish = (error) => {
          channel.off('storyRendered', onOk)
          channel.off('storyErrored', onErr)
          channel.off('storyThrewException', onErr)
          channel.off('storyMissing', onErr)
          clearTimeout(timer)
          resolve(error)
        }
        const onOk = () => finish(null)
        const onErr = (arg) => finish(String(arg?.message ?? arg))
        const timer = setTimeout(() => finish('render timeout'), 15000)
        channel.on('storyRendered', onOk)
        channel.on('storyErrored', onErr)
        channel.on('storyThrewException', onErr)
        channel.on('storyMissing', onErr)
        channel.emit('updateGlobals', { globals: { theme } })
        channel.emit('setCurrentStory', { storyId: id, viewMode: 'story' })
        channel.emit('forceRemount', { storyId: id })
      })
  }
  await setup()
  for (let id = stories.pop(); id; id = stories.pop()) {
    for (const theme of ['light', 'dark']) {
      const label = `${theme} ${id}`
      inflight.set(context, label)
      try {
        await withTimeout(check(id, theme), 60000)
      } catch (error) {
        failures++
        console.error(`FAIL ${label}: ${error.message}`)
        await setup().catch(() => {})
      }
    }
  }
  await context.close()

  async function check(id, theme) {
    const render = () => page.evaluate(([i, t]) => window.__pynRender(i, t), [id, theme])
    let error
    try {
      error = await render()
    } catch {
      await setup()
      error = await render()
    }
    if (error) throw new Error(error)
    const dark = await page.evaluate(() => document.documentElement.dataset.theme === 'dark')
    if (dark !== (theme === 'dark')) throw new Error(`page is not in ${theme} mode`)
    await page.evaluate(() => document.fonts.ready)
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
    checked++
    const bad = violations.filter((v) => {
      const key = `${id}|${v.id}`
      if (allowed.has(key)) used.add(key)
      return !allowed.has(key)
    })
    if (bad.length === 0) return
    failures += bad.length
    console.error(`FAIL ${theme} ${id}: ${bad.length} violation(s)`)
    for (const v of bad) {
      console.error(`  ${v.id} (${v.impact}): ${v.help}`)
      for (const node of v.nodes.slice(0, 3))
        console.error(`    ${node.target.join(' ')}: ${node.failureSummary?.split('\n').join(' ')}`)
      if (v.nodes.length > 3) console.error(`    ...and ${v.nodes.length - 3} more`)
    }
  }
}

function withTimeout(promise, ms) {
  let timer
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms / 1000}s`)), ms)
  })
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer))
}

const expected = stories.length * 2
const browser = await chromium.launch()
try {
  await Promise.all(Array.from({ length: WORKERS }, () => worker(browser)))
} finally {
  await browser.close()
  server.close()
}

const known = new Set(all)
for (const { story } of exceptions) {
  if (!known.has(story)) {
    console.error(`FAIL exception names a story that does not exist: ${story}`)
    failures++
  }
}
if (!prefixes.length) {
  for (const key of allowed) {
    if (mine.has(key.split('|')[0]) && !used.has(key) && !key.endsWith('|*')) {
      console.error(`FAIL stale exception: ${key}`)
      failures++
    }
  }
}
const part = shards > 1 ? ` (shard ${shard}/${shards} of ${all.length} stories)` : ''
console.log(`${checked} story checks${part}, ${failures} failure(s)`)
if (failures > 0 || checked !== expected) process.exit(1)
