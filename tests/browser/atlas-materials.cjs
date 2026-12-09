const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
const root = process.env.ATLAS_ARTIFACT_DIR || 'artifacts.local/atlas-v1.6.2'
const candidates = process.env.MATERIAL_CANDIDATES
  ? ['before', 'glass', 'solid']
  : ['final']
fs.mkdirSync(root, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
  })
  try {
    const snapshots = {}
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({
          viewport: { width: 1440, height: 900 },
        }),
        errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (['warning', 'error'].includes(m.type())) errors.push(m.text())
      })
      const button = (name) => page.getByRole('button', { name, exact: true })
      await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
      await button('3D').click()
      if (theme === 'dark') await button('Use dark theme').click()
      const geometry = () =>
        page.evaluate(() => ({
          camera: document.querySelector('.atlas-isometric').dataset.view,
          points: [
            ...document.querySelectorAll(
              '.atlas-isometric polygon,.atlas-isometric polyline',
            ),
          ].map((e) => e.getAttribute('points')),
          labels: [
            ...document.querySelectorAll(
              '.city-labels text,.city-labels rect,.city-artifacts',
            ),
          ].map((e) => [
            e.getAttribute('x'),
            e.getAttribute('y'),
            e.getAttribute('width'),
            e.getAttribute('height'),
          ]),
          routes: [...document.querySelectorAll('.city-route-halo')].map((e) =>
            e.getAttribute('d'),
          ),
        }))
      const capture = async (state) => {
        const before = await geometry()
        snapshots[`${theme}-${state}`] = before
        // Freeze only the visual animations for identical dot positions across materials.
        // The engine is not advanced or sent synthetic arrival events.
        const cdp = await page.context().newCDPSession(page)
        await page.evaluate(() =>
          document.getAnimations().forEach((a) => a.pause()),
        )
        for (const candidate of candidates) {
          const style =
            candidate === 'glass' || candidate === 'solid'
              ? await page.addStyleTag({
                  content: fs.readFileSync(
                    `${process.env.MATERIAL_CANDIDATES}/${candidate}.css`,
                    'utf8',
                  ),
                })
              : null
          fs.mkdirSync(`${root}/${candidate}`, { recursive: true })
          const shot = await cdp.send('Page.captureScreenshot', {
            format: 'png',
          })
          fs.writeFileSync(
            `${root}/${candidate}/1440-${theme}-${state}.png`,
            Buffer.from(shot.data, 'base64'),
          )
          assert.deepEqual(
            await geometry(),
            before,
            'Materials must not alter geometry or camera',
          )
          if (style) await style.evaluate((e) => e.remove())
        }
        await cdp.detach()
        await page.evaluate(() =>
          document.getAnimations().forEach((a) => a.play()),
        )
      }
      await capture('overview')
      await page.getByRole('combobox').selectOption('upload-image')
      await capture('upload')
      await button('Application shell').click()
      await button('Start').click()
      await page.waitForFunction(
        () => document.querySelector('main').dataset.phase === 'animating',
      )
      await page.waitForTimeout(150)
      await capture('selected-current')
      await page.waitForFunction(
        () => document.querySelector('main').dataset.phase === 'waiting',
      )
      await button('Close component details').click()
      for (let i = 1; i < 5; i++) {
        await button('Next').click()
        if (i === 1) {
          await page.waitForFunction(
            () => document.querySelector('main').dataset.phase === 'animating',
          )
          await page.waitForTimeout(150)
          await capture('active')
        }
        await page.waitForFunction(() =>
          ['waiting', 'completed'].includes(
            document.querySelector('main').dataset.phase,
          ),
        )
      }
      await page.waitForTimeout(450)
      await capture('artifacts')
      await button('Application shell').click()
      await capture('inspector')
      assert.deepEqual(errors, [])
      console.log(
        `${theme}: ${candidates.join(', ')}; six states; identical geometry/camera; console clean`,
      )
      await page.close()
    }
    fs.writeFileSync(
      `${root}/${candidates[0]}-geometry.json`,
      JSON.stringify(snapshots, null, 2),
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
