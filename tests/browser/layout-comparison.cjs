// Generate layouts.json with LAYOUT_REPORT=1 npm test -- tests/layout/comparison.test.js.
// Uses the production UI's unchanged cards, labels, edges, and list; replaces only
// their static geometry from the pure-layout report. No product layout selector.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const fs = require('node:fs')
const layouts = JSON.parse(
  fs.readFileSync('artifacts.local/v1.1/layouts.json', 'utf8'),
)
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    })
    for (const entry of layouts) {
      await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
      await page
        .getByRole('button', { name: 'Workflow Explorer', exact: true })
        .click()
      await page.getByRole('combobox').selectOption(entry.workflow)
      await page.waitForFunction(
        () => !!document.querySelector('#workflow-mode .signal'),
      )
      await page.evaluate(({ nodes, edges, viewport }) => {
        for (const node of nodes) {
          const el = [
            ...document.querySelectorAll('#workflow-mode .react-flow__node'),
          ].find((e) => e.dataset.id === node.id)
          el.style.transform = `translate(${node.x}px, ${node.y}px)`
        }
        for (const edge of edges) {
          const el = [
            ...document.querySelectorAll('#workflow-mode .react-flow__edge'),
          ]
            .find((e) => e.dataset.id === edge.id)
            .querySelector('.signal')
          el.setAttribute(
            'transform',
            `translate(${edge.origin.x} ${edge.origin.y}) scale(1)`,
          )
          const d = edge.route
            .map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`)
            .join(' ')
          el.querySelector('path').setAttribute('d', d)
          const arrow = el.querySelector('.signal-direction')
          arrow.setAttribute(
            'd',
            edge.backwards ? 'M 3 -3 L -2 0 L 3 3' : 'M -3 -3 L 2 0 L -3 3',
          )
          arrow.style.offsetPath = `path('${d}')`
        }
        document.querySelector(
          '#workflow-mode .react-flow__viewport',
        ).style.transform =
          `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`
      }, entry)
      await page.screenshot({
        path: `artifacts.local/v1.1/${entry.strategy}-${entry.workflow}.png`,
      })
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
