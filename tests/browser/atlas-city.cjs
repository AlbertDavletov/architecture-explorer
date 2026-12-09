// Comparable production captures for the reviewed city and its replacement.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
const stage = process.env.CITY_STAGE || 'after',
  folder = `${process.env.CITY_ROOT || 'artifacts.local/atlas-v1.6.1'}/${stage}`
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
    ])
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage({ viewport: { width, height } }),
          errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (m) => {
          if (['warning', 'error'].includes(m.type())) errors.push(m.text())
        })
        const button = (name) =>
            page.getByRole('button', { name, exact: true }),
          shot = (name) =>
            page.screenshot({
              path: `${folder}/${width}-${theme}-${name}.png`,
            }),
          phase = (s) =>
            page.waitForFunction(
              (s) => document.querySelector('main').dataset.phase === s,
              s,
            )
        await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
        if (theme === 'dark') await button('Use dark theme').click()
        await page.waitForTimeout(400) // Let the unchanged 2D border transition settle.
        await shot('2d')
        await button('3D').click()
        await shot('overview')
        await page.getByRole('combobox').selectOption('upload-image')
        await shot('upload')
        for (let i = 0; i < 5; i++) {
          await button(i ? 'Next' : 'Start').click()
          await phase('animating')
          assert.equal(await page.locator('.traveler').count(), 1)
          if (i === 1) {
            await page.waitForTimeout(350)
            await shot('active')
          }
          await phase(i === 4 ? 'completed' : 'waiting')
        }
        await page.waitForTimeout(450)
        await shot('artifacts')
        await button('Application shell').click()
        await shot('inspector')
        if (stage === 'before' && width < 1200) {
          await page.locator('.atlas-isometric').focus()
          await page.keyboard.press('Home')
        } else await button('Overview').click()
        await shot('inspector-overview')
        await button('Close component details').click()
        await button('Overview').click()
        for (const id of ['open-document', 'save-changes']) {
          await page.getByRole('combobox').selectOption(id)
          await shot(id)
        }
        assert.deepEqual(errors, [])
        console.log(
          `${stage}: ${width}x${height} ${theme}, all captures; console clean`,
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
