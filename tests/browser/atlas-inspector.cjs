const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict'),
  fs = require('node:fs')
const folder = 'artifacts.local/atlas-v1.4.1'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
      [320, 480],
    ]) {
      const page = await browser.newPage({ viewport: { width, height } }),
        errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (['error', 'warning'].includes(m.type())) errors.push(m.text())
      })
      const button = (name) => page.getByRole('button', { name, exact: true }),
        panel = () =>
          page.getByRole('complementary', { name: 'Component details' })
      const phase = (s) =>
        page.waitForFunction(
          (s) => document.querySelector('main').dataset.phase === s,
          s,
        )
      const view = () =>
        page.locator('.react-flow__viewport').getAttribute('style')
      const reveal = async (locator) => {
        for (let i = 0; i < 16; i++) {
          const b = await locator.boundingBox(),
            c = await page.locator('.atlas-flow').boundingBox()
          if (
            b.x >= c.x + 4 &&
            b.x + b.width <= c.x + c.width - 4 &&
            b.y >= c.y + 4 &&
            b.y + b.height <= c.y + c.height - 4
          )
            return
          const start = await page.evaluate((c) => {
            for (let y = c.y + 8; y < c.y + c.height - 8; y += 15)
              for (let x = c.x + 8; x < c.x + c.width - 8; x += 15)
                if (
                  document
                    .elementFromPoint(x, y)
                    ?.classList.contains('react-flow__pane')
                )
                  return { x, y }
            throw Error('No pan surface')
          }, c)
          const dx = Math.max(
              -c.width * 0.4,
              Math.min(c.width * 0.4, c.x + c.width / 2 - b.x - b.width / 2),
            ),
            dy = Math.max(
              -c.height * 0.4,
              Math.min(c.height * 0.4, c.y + c.height / 2 - b.y - b.height / 2),
            )
          await page.mouse.move(start.x, start.y)
          await page.mouse.down()
          await page.mouse.move(start.x + dx, start.y + dy, { steps: 8 })
          await page.mouse.up()
        }
        throw Error('Unable to reveal component')
      }
      await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
      await button('Application shell').waitFor()
      await page.getByRole('combobox').selectOption('upload-image')
      const camera = await view()
      await button('Application shell').click()
      await panel().waitFor()
      assert.equal(await page.getByRole('dialog').count(), 0)
      assert.equal(await view(), camera)
      await panel().evaluate((el) => (el.dataset.identity = 'same'))
      await reveal(button('Processing'))
      const panned = await view()
      await button('Processing').click()
      assert.equal(await panel().getAttribute('data-identity'), 'same')
      assert.equal(await view(), panned)
      assert.ok(await panel().getByText('Loom Media Team (fictional)').count())
      for (const [id, count] of [
        ['upload-image', 5],
        ['open-document', 6],
        ['save-changes', 6],
      ]) {
        await page.getByRole('combobox').selectOption(id)
        for (let i = 0; i < count; i++) {
          await button(i ? 'Next' : 'Start').click()
          await phase('animating')
          assert.equal(await page.locator('.traveler').count(), 1)
          await phase(i === count - 1 ? 'completed' : 'waiting')
          assert.equal(await view(), panned)
          assert.equal(await panel().getAttribute('data-identity'), 'same')
        }
        if (id === 'upload-image') {
          const markers = await page
            .locator('.artifact-marker')
            .evaluateAll((es) =>
              es.map((e) => {
                const r = e.getBoundingClientRect(),
                  b = e
                    .closest('.react-flow__node')
                    .querySelector('.atlas-node'),
                  c = b.getBoundingClientRect(),
                  t = b.querySelector('small').getBoundingClientRect()
                return {
                  inside:
                    r.left >= c.left &&
                    r.right <= c.right &&
                    r.bottom <= c.bottom &&
                    r.top >= t.bottom,
                  font:
                    (parseFloat(getComputedStyle(e).fontSize) * r.height) /
                    e.offsetHeight,
                }
              }),
            )
          assert.equal(markers.length, 5)
          assert.ok(
            markers.every((m) => m.inside && m.font >= 10.8),
            JSON.stringify(markers),
          )
          assert.ok(
            await panel()
              .getByRole('region', { name: 'Component artifacts' })
              .count(),
          )
          await page.screenshot({ path: `${folder}/${width}-light.png` })
          await button('Use dark theme').click()
          await page.screenshot({ path: `${folder}/${width}-dark.png` })
          assert.equal(await view(), panned)
          await button('Use light theme').click()
        }
      }
      await button('Close component details').click()
      assert.equal(await panel().count(), 0)
      assert.equal(await view(), panned)
      assert.deepEqual(errors, [])
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollHeight <= innerHeight,
        ),
        true,
      )
      console.log(
        `${width}x${height}: non-modal selection, all tours with panel open, markers and themes passed`,
      )
      await page.close()
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
