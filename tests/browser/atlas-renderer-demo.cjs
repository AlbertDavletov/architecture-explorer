// Short production walkthrough; no test-only state mutation or playback shortcuts.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
const folder = process.env.ATLAS_ARTIFACT_DIR || 'artifacts.local/atlas-v1.4.2'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        recordVideo: {
          dir: folder + '/video',
          size: { width: 1440, height: 900 },
        },
      }),
      page = await context.newPage(),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) errors.push(m.text())
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
    await button('Application shell').waitFor()
    await page.waitForTimeout(700)
    await button('3D').click()
    await page.waitForTimeout(800)
    await page.getByRole('combobox').selectOption('upload-image')
    for (let i = 0; i < 5; i++) {
      await button(i ? 'Next' : 'Start').click()
      await page.waitForFunction(() =>
        ['waiting', 'completed'].includes(
          document.querySelector('main').dataset.phase,
        ),
      )
      await page.waitForTimeout(450)
      await button(i === 2 ? '2D' : '3D').click()
      assert.equal(
        await page.locator('.atlas-steps [data-state="completed"]').count(),
        i + 1,
      )
      await page.waitForTimeout(650)
    }
    await button('Use dark theme').click()
    await page.waitForTimeout(1000)
    await button('Application shell').click()
    await page.waitForTimeout(700)
    await button('Overview').click()
    await page.waitForTimeout(700)
    await page.screenshot({ path: folder + '/demo-inspector-dark.png' })
    await button('Close component details').click()
    await button('2D').click()
    await page.waitForTimeout(1000)
    await button('3D').click()
    await page.waitForTimeout(800)
    assert.deepEqual(errors, [])
    const video = page.video()
    await context.close()
    await video.saveAs(folder + '/atlas-renderers.webm')
    console.log(
      'Recorded one Upload workflow, alternating renderers without resetting progress; console clean.',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
