const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict'),
  fs = require('node:fs')
const folder = process.env.ATLAS_ARTIFACT_DIR || 'artifacts.local/atlas-v1.4.2'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  const results = []
  try {
    for (const [width, height, reduced] of [
      [1440, 900, false],
      [1024, 768, false],
      [390, 844, false],
      [320, 480, false],
      [1440, 900, true],
      [390, 844, true],
    ]) {
      const page = await browser.newPage({
          viewport: { width, height },
          reducedMotion: reduced ? 'reduce' : 'no-preference',
        }),
        errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (['warning', 'error'].includes(m.type())) errors.push(m.text())
      })
      const button = (name) => page.getByRole('button', { name, exact: true }),
        active = () => page.locator('.atlas-renderer[aria-hidden="false"]'),
        phase = (s) =>
          page.waitForFunction(
            (s) => document.querySelector('main').dataset.phase === s,
            s,
          ),
        camera = async () =>
          active()
            .getAttribute('data-renderer')
            .then((mode) =>
              mode === '2d'
                ? page.locator('.react-flow__viewport').getAttribute('style')
                : page.locator('.atlas-isometric').getAttribute('data-view'),
            ),
        completed = () =>
          page.locator('.atlas-steps [data-state="completed"]').count(),
        shot = async (name) => {
          if (!reduced)
            await page.screenshot({ path: `${folder}/${width}-${name}.png` })
        }
      const reveal = async (locator) => {
        for (let i = 0; i < 24; i++) {
          const b = await locator.boundingBox(),
            c = await active()
              .locator('.atlas-flow,.atlas-isometric')
              .boundingBox()
          if (
            b.x >= c.x + 4 &&
            b.x + b.width <= c.x + c.width - 4 &&
            b.y >= c.y + 4 &&
            b.y + b.height <= c.y + c.height - 4
          )
            return
          const start = await page.evaluate((c) => {
              for (let y = c.y + 8; y < c.y + c.height - 8; y += 15)
                for (let x = c.x + 8; x < c.x + c.width - 8; x += 15) {
                  const el = document.elementFromPoint(x, y)
                  if (
                    el?.classList.contains('react-flow__pane') ||
                    (el?.closest('.atlas-isometric') &&
                      !el?.closest('foreignObject, [role=button]'))
                  )
                    return { x, y }
                }
              throw Error('No pan surface')
            }, c),
            dx = Math.max(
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
        throw Error('Cannot reveal component')
      }
      const isolate = async () => {
        const hidden = page.locator('.atlas-renderer[aria-hidden="true"]')
        if (!(await hidden.count())) return
        assert.ok(
          await hidden.evaluate(
            (e) => e.inert && getComputedStyle(e).opacity === '0',
          ),
        )
        await hidden
          .locator('[data-component-id]')
          .first()
          .evaluate((e) => (e.style.visibility = 'visible'))
        assert.equal(await hidden.locator('.traveler').count(), 0)
        assert.ok(
          await hidden.evaluate((e) => {
            const r = e.getBoundingClientRect()
            return !e.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            )
          }),
        )
      }
      await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
      await button('Application shell').waitFor()
      assert.equal(await active().getAttribute('data-renderer'), '2d')
      await shot('2d-overview')
      const saved2D = await camera()
      await button('3D').click()
      await isolate()
      await shot('3d-overview')
      assert.equal(await active().locator('[data-component-id]').count(), 15)
      assert.equal(await active().locator('.signal').count(), 0)
      const initial3D = await camera()
      const surface = page.locator('.atlas-isometric'),
        box = await surface.boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.wheel(0, -100)
      await page.waitForTimeout(100)
      assert.notEqual(await camera(), initial3D)
      await surface.focus()
      await page.keyboard.press('ArrowRight')
      const panned3D = await camera()
      await button('2D').click()
      await isolate()
      assert.equal(await camera(), saved2D)
      await button('3D').click()
      assert.equal(await camera(), panned3D)
      await button('Overview').click()
      if (width >= 1024) assert.equal(await camera(), initial3D)
      else {
        const fit = await camera()
        await button('Overview').click()
        assert.equal(
          await camera(),
          fit,
          'Explicit Overview is stable on mobile',
        )
        const city = await page.locator('.atlas-isometric>g').boundingBox(),
          bounds = await surface.boundingBox()
        assert.ok(
          city.x >= bounds.x && city.x + city.width <= bounds.x + bounds.width,
        )
      }
      for (const mode of ['2D', '3D']) {
        await button(mode).click()
        await isolate()
        const panel = active(),
          componentGeometry = () =>
            panel
              .locator('[data-component-id]')
              .evaluateAll((es) =>
                es.map((e) => [
                  e.dataset.componentId,
                  e.getAttribute('data-position') ??
                    e.closest('foreignObject')?.getAttribute('x') ??
                    e.closest('.react-flow__node')?.style.transform,
                ]),
              )
        const geometry = await componentGeometry(),
          stable = await camera()
        for (const [id, count] of [
          ['upload-image', 5],
          ['open-document', 6],
          ['save-changes', 6],
        ]) {
          await page.getByRole('combobox').selectOption(id)
          assert.equal(await panel.locator('.signal').count(), count)
          assert.equal(await panel.locator('[data-component-id]').count(), 15)
          for (let i = 0; i < count; i++) {
            const before = await panel.locator('.artifact-marker').count()
            await button(i ? 'Next' : 'Start').click()
            await phase('animating')
            assert.equal(await page.locator('.traveler').count(), 1)
            assert.equal(await panel.locator('.traveler').count(), 1)
            assert.equal(
              await button(mode === '2D' ? '3D' : '2D').isDisabled(),
              true,
            )
            assert.equal(
              await panel.locator('.artifact-marker').count(),
              before,
            )
            // Check actual CSS motion direction and path geometry against its arrow.
            const signal = await panel
              .locator('.signal:has(.traveler)')
              .evaluate((el) => {
                const dot = el.querySelector('.traveler'),
                  arrow = el.querySelector('.signal-direction'),
                  path = el.querySelector('path')
                return {
                  direction: getComputedStyle(dot).animationDirection,
                  arrow: arrow.getAttribute('d'),
                  length: path.getTotalLength(),
                  animation: getComputedStyle(dot).animationName,
                }
              })
            assert.ok(signal.length > 0)
            assert.equal(
              signal.direction === 'reverse',
              signal.arrow.startsWith('M 3'),
            )
            if (reduced) assert.equal(signal.animation, 'none')
            if (id === 'upload-image' && i === 1)
              await shot(`${mode.toLowerCase()}-active-store`)
            await phase(i === count - 1 ? 'completed' : 'waiting')
            assert.equal(await completed(), i + 1)
            assert.equal(await page.locator('.traveler').count(), 0)
            assert.equal(await camera(), stable)
            assert.deepEqual(await componentGeometry(), geometry)
          }
          if (id === 'upload-image') {
            assert.equal(await panel.locator('.artifact-marker').count(), 5)
            assert.equal(
              await panel.locator('.artifact-marker.reference').count(),
              1,
            )
            const frame = await page.locator('.artifact-state').textContent()
            await shot(`${mode.toLowerCase()}-artifacts-light`)
            await button('Use dark theme').click()
            await shot(`${mode.toLowerCase()}-artifacts-dark`)
            assert.equal(await camera(), stable)
            await button('Use light theme').click()
            for (let j = 0; j < 3; j++) {
              await button(mode === '2D' ? '3D' : '2D').click()
              await isolate()
              assert.equal(
                await active().locator('.artifact-marker').count(),
                5,
              )
              assert.equal(
                await page.locator('.artifact-state').textContent(),
                frame,
              )
              assert.equal(await completed(), 5)
              await button(mode).click()
              await isolate()
              assert.equal(await camera(), stable)
            }
          }
        }
        await page.getByRole('combobox').selectOption('upload-image')
        const shell = panel.getByRole('button', {
          name: 'Application shell',
          exact: true,
        })
        await reveal(shell)
        const beforeInspector = await camera()
        await shell.click()
        const inspector = page.getByRole('complementary', {
          name: 'Component details',
        })
        await inspector.waitFor()
        assert.equal(await camera(), beforeInspector)
        await button('Start').click()
        await phase('waiting')
        assert.equal(await completed(), 1)
        await shot(`${mode.toLowerCase()}-inspector`)
        const other = mode === '2D' ? '3D' : '2D'
        await button(other).click()
        assert.equal(
          await active()
            .locator('[data-component-id="shell"]')
            .getAttribute('aria-pressed'),
          'true',
        )
        assert.equal(await inspector.count(), 1)
        await button('Close component details').click()
        assert.ok(
          await active()
            .locator('[data-component-id="shell"]')
            .evaluate((e) => document.activeElement === e),
        )
        await button(mode).click()
        assert.equal(await camera(), beforeInspector)
      }
      // Cancel during a real signal, then change renderer; pending fallback cannot finish the new tour.
      await page.getByRole('combobox').selectOption('upload-image')
      await button('Start').click()
      await phase('animating')
      await page.getByRole('combobox').selectOption('save-changes')
      await button('2D').click()
      await page.waitForTimeout(1200)
      await phase('preview')
      assert.equal(await completed(), 0)
      assert.deepEqual(errors, [])
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight,
        ),
      )
      const result = { width, height, reduced, passed: true, console: errors }
      results.push(result)
      console.log(JSON.stringify(result))
      fs.writeFileSync(
        `${folder}/results.json`,
        JSON.stringify(results, null, 2),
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
