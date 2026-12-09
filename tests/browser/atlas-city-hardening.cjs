// Production geometry and computed-material checks, complementing playback tests.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
  })
  try {
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
      [320, 480],
    ]) {
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage({ viewport: { width, height } }),
          errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (m) => {
          if (['warning', 'error'].includes(m.type())) errors.push(m.text())
        })
        const button = (name) => page.getByRole('button', { name, exact: true })
        await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
        await button('3D').click()
        if (theme === 'dark') await button('Use dark theme').click()
        const canvas = page.locator('.atlas-isometric'),
          camera = () => canvas.getAttribute('data-view'),
          geometry = () =>
            page
              .locator('.city-building')
              .evaluateAll((es) => es.map((e) => e.dataset.position)),
          initial = await camera(),
          positions = await geometry()
        const glass = await page.locator('.city-building').evaluateAll((es) =>
          es.map((e) => ({
            opacity: getComputedStyle(e).opacity,
            faces: [
              ...e.querySelectorAll('.city-roof,.city-front,.city-side'),
            ].map((face) => Number(getComputedStyle(face).fillOpacity)),
          })),
        )
        assert.ok(glass.every((b) => b.opacity === '1'))
        assert.ok(glass.every((b) => b.faces.every((a) => a > 0 && a < 1)))
        assert.ok(glass.every((b) => new Set(b.faces).size === 3))
        assert.ok(
          await page
            .locator(
              '.city-labels,.city-name,.city-nameplate,.city-district-name',
            )
            .evaluateAll((es) =>
              es.every(
                (e) =>
                  getComputedStyle(e).opacity === '1' &&
                  getComputedStyle(e).fillOpacity === '1',
              ),
            ),
        )
        const platforms = await page
          .locator('.city-district')
          .evaluateAll((es) =>
            es.map((e) => ({
              corners: e.querySelector('.city-platform').points.numberOfItems,
              fronts: e.querySelectorAll('.city-platform-front').length,
              sides: e.querySelectorAll('.city-platform-side').length,
              grid: e.querySelector('.city-grid')?.getAttribute('d'),
              gridOpacity: parseFloat(
                getComputedStyle(e.querySelector('.city-grid')).opacity,
              ),
            })),
          )
        assert.equal(platforms.length, 6)
        assert.ok(
          platforms.every(
            (p) =>
              p.corners === 4 &&
              p.fronts === 1 &&
              p.sides === 1 &&
              p.grid &&
              p.gridOpacity > 0 &&
              p.gridOpacity < 0.5,
          ),
        )
        await button('Application shell').click()
        assert.equal(await camera(), initial, 'Inspector preserves camera')
        assert.equal(await page.locator('.city-selection').count(), 0)
        const materials = await page
          .locator('.city-building.selected')
          .evaluate((e) =>
            [...e.querySelectorAll('.city-roof,.city-front,.city-side')].map(
              (f) => ({
                stroke: getComputedStyle(f).stroke,
                width: parseFloat(getComputedStyle(f).strokeWidth),
              }),
            ),
          )
        assert.equal(materials.length, 3)
        assert.ok(
          materials.every(
            (m) => m.width >= 3 && m.stroke === materials[0].stroke,
          ),
          'Whole building selection',
        )
        await page.getByRole('combobox').selectOption('upload-image')
        const contrast = await page.evaluate(() => {
          const opacity = (selector) =>
            Number(
              getComputedStyle(document.querySelector(selector)).fillOpacity,
            )
          return {
            participant: opacity('.city-building.related .city-roof'),
            unrelated: opacity('.city-building.dimmed .city-roof'),
            groupOpaque: [...document.querySelectorAll('.city-building')].every(
              (e) => getComputedStyle(e).opacity === '1',
            ),
          }
        })
        assert.ok(
          contrast.participant > contrast.unrelated && contrast.groupOpaque,
        )
        await button('Start').click()
        await page.waitForFunction(
          () => document.querySelector('main').dataset.phase === 'animating',
        )
        const running = await page.evaluate(() => {
          const selected = document.querySelector(
              '.city-building.selected.current',
            ),
            traveler = document.querySelector('.atlas-isometric .traveler'),
            arrow = traveler
              .closest('.signal-visual')
              .querySelector('.signal-direction')
          return {
            coexist:
              !!selected &&
              getComputedStyle(selected.querySelector('.city-cornice'))
                .stroke !==
                getComputedStyle(selected.querySelector('.city-roof')).stroke,
            same: traveler.style.offsetPath === arrow.style.offsetPath,
            count: document.querySelectorAll('.traveler').length,
          }
        })
        assert.deepEqual(running, { coexist: true, same: true, count: 1 })
        assert.ok(
          await page
            .locator('.city-building.current .city-roof')
            .evaluateAll(
              (es, participant) =>
                es.every(
                  (e) => Number(getComputedStyle(e).fillOpacity) > participant,
                ),
              contrast.participant,
            ),
        )
        assert.ok(
          await page
            .locator(
              '.city-artifacts,.city-artifacts .artifact-markers,.city-artifacts .artifact-marker',
            )
            .evaluateAll(
              (es) =>
                es.length > 0 &&
                es.every((e) => getComputedStyle(e).opacity === '1'),
            ),
        )
        await page.waitForFunction(
          () => document.querySelector('main').dataset.phase === 'waiting',
        )
        await button('Clear workflow').click()
        assert.equal(await camera(), initial)
        await button('Overview').click()
        const fit = await camera()
        const framing = await page.evaluate(() => {
          const s = document
              .querySelector('.atlas-isometric')
              .getBoundingClientRect(),
            c = document
              .querySelector('.atlas-isometric>g')
              .getBoundingClientRect(),
            p = document
              .querySelector('.atlas-inspector')
              .getBoundingClientRect()
          return {
            inside:
              c.left >= s.left &&
              c.right <= s.right &&
              c.top >= s.top &&
              c.bottom <= s.bottom,
            covered:
              c.left < p.right &&
              c.right > p.left &&
              c.top < p.bottom &&
              c.bottom > p.top,
          }
        })
        assert.ok(
          framing.inside && !framing.covered,
          'Overview fits actual available area',
        )
        await button('2D').click()
        await button('3D').click()
        assert.equal(await camera(), fit)
        assert.deepEqual(await geometry(), positions)
        await button('Close component details').click()
        await button('Overview').click()
        for (const workflow of [
          'upload-image',
          'open-document',
          'save-changes',
        ]) {
          await page.getByRole('combobox').selectOption(workflow)
          const findings = await page.evaluate(() => {
            const issues = []
            for (const edge of document.querySelectorAll(
              '.city-connections>[data-edge-id]',
            )) {
              const path = edge.querySelector('.signal-visual>path'),
                d = path.getAttribute('d'),
                length = path.getTotalLength(),
                arrow = edge.querySelector('.signal-direction'),
                css = arrow.style.offsetPath.slice(6, -2)
              const motion = document.createElementNS(
                'http://www.w3.org/2000/svg',
                'path',
              )
              motion.setAttribute('d', css)
              if (
                !/[QC]/.test(d) ||
                /L/.test(d) ||
                Math.abs(motion.getTotalLength() - length) > 0.01
              )
                issues.push('curve contract: ' + edge.dataset.edgeId)
              for (const t of [0, 0.25, 0.5, 0.75, 1]) {
                const a = path.getPointAtLength(length * t),
                  b = motion.getPointAtLength(motion.getTotalLength() * t)
                if (Math.hypot(a.x - b.x, a.y - b.y) > 0.01)
                  issues.push('motion path mismatch: ' + edge.dataset.edgeId)
              }
              const obstacles = [...document.querySelectorAll('.city-building')]
                .filter(
                  (b) =>
                    ![edge.dataset.source, edge.dataset.target].includes(
                      b.dataset.componentId,
                    ),
                )
                .flatMap((b) => [...b.querySelectorAll('polygon')])
              for (let t = 0; t <= length; t += 2) {
                const p = path.getPointAtLength(t)
                if (obstacles.some((b) => b.isPointInFill(p))) {
                  issues.push('building collision: ' + edge.dataset.edgeId)
                  break
                }
              }
            }
            return issues
          })
          assert.deepEqual(findings, [])
          assert.deepEqual(await geometry(), positions)
        }
        assert.deepEqual(errors, [])
        console.log(
          `${width}x${height} ${theme}: full selection, Inspector fit, stable geometry, all three curved graphs passed`,
        )
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
