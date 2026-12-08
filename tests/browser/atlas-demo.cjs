// Focused presentation recording. Uses the same environment variables as atlas.cjs.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
const folder = 'artifacts.local/atlas-v1.3'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: {
        dir: folder + '/video',
        size: { width: 1440, height: 900 },
      },
    })
    const page = await context.newPage(),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) errors.push(m.text())
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    const shot = (name) =>
      page.screenshot({ path: `${folder}/demo-${name}.png` })
    await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
    await page.locator('.atlas-node').first().waitFor()
    await page.waitForTimeout(700)
    await shot('overview')
    // An ordinary user zoom makes the upper workflow region easier to read.
    await page.mouse.move(850, 250)
    await page.mouse.wheel(0, -120)
    await page.waitForTimeout(500)
    await page.getByRole('combobox').selectOption('upload-image')
    await page.waitForTimeout(800)
    await shot('preview')
    const camera = await page
      .locator('.react-flow__viewport')
      .getAttribute('style')
    for (let i = 0; i < 5; i++) {
      await button(i ? 'Next' : 'Start').click()
      await page.waitForFunction(
        () => document.querySelector('main').dataset.phase === 'animating',
      )
      if (i === 1) await shot('copy-active')
      await page.waitForFunction(() =>
        ['waiting', 'completed'].includes(
          document.querySelector('main').dataset.phase,
        ),
      )
      await page.waitForTimeout(750)
      await shot(
        ['before-copy', 'after-copy', 'preview-created', 'reference', 'final'][
          i
        ],
      )
      assert.equal(
        await page.locator('.react-flow__viewport').getAttribute('style'),
        camera,
      )
    }
    await button('Processing').click()
    await page.waitForTimeout(900)
    await shot('inspector')
    await page.keyboard.press('Escape')
    await button('Use dark theme').click()
    await page.waitForTimeout(900)
    await shot('dark')
    await button('Clear workflow').click()
    await page.waitForTimeout(700)
    await button('Use light theme').click()
    await shot('cleared')
    assert.equal(await page.locator('.signal,.artifact-marker').count(), 0)
    assert.deepEqual(errors, [])
    const video = page.video()
    await context.close()
    fs.copyFileSync(await video.path(), folder + '/upload-lifecycle.webm')
    console.log(
      'Recorded Upload lifecycle, retained copies, reference, Inspector, theme and clear.',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
