// Fails when the chips of one issue row or board card sit at different heights. Needs a Storybook build and a Playwright Chromium.
// Usage: node scripts/alignment.mjs
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const siteDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'storybook-static')
const STORIES = [
  {
    id: 'issues-pynissuelist--chips-together',
    ready: '[data-issue] [data-label-chip]',
    chips: '[data-issue] :is([data-type], [data-internal], [data-label-chip], [data-milestone])',
    min: 5,
  },
  {
    id: 'boards-pynboardcard--chips-together',
    ready: '[data-card] [data-label-chip]',
    chips:
      '[data-card] :is([data-label-chip], [data-team] > span:last-child, [data-sprint], [data-carried])',
    min: 2,
  },
]
const TOLERANCE = 0.75
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }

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

const browser = await chromium.launch()
let failures = 0
try {
  for (const story of STORIES)
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } })
      await page.goto(
        `http://127.0.0.1:${server.address().port}/iframe.html?id=${story.id}&viewMode=story`,
      )
      await page.waitForSelector(story.ready)
      await page.evaluate(() => document.fonts.ready)
      // Middle of each item's own text; all of them use one font size, so equal means one baseline.
      const items = await page.$$eval(story.chips, (els) =>
        els.map((el) => {
          const text = [...el.childNodes].findLast((n) => n.nodeType === 3 && n.data.trim())
          const range = document.createRange()
          range.selectNodeContents(text)
          const box = range.getBoundingClientRect()
          return { name: el.textContent.trim(), middle: box.top + box.height / 2 }
        }),
      )
      // Items that wrapped to another line are compared within that line.
      const lines = []
      for (const item of items) {
        const line = lines.find((l) => Math.abs(l[0].middle - item.middle) < 10)
        if (line) line.push(item)
        else lines.push([item])
      }
      if (items.length < story.min) {
        failures++
        console.error(
          `FAIL ${width}px: found ${items.length} chips, expected at least ${story.min}`,
        )
      }
      for (const line of lines)
        for (const item of line.slice(1))
          if (Math.abs(item.middle - line[0].middle) > TOLERANCE) {
            failures++
            console.error(
              `FAIL ${width}px: "${item.name}" is ${(item.middle - line[0].middle).toFixed(1)}px off "${line[0].name}"`,
            )
          }
      await page.close()
    }
} finally {
  await browser.close()
  server.close()
}
console.log(`alignment: ${failures} failure(s)`)
if (failures > 0) process.exit(1)
