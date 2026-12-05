// Production Chromium regression; no project dependency changes required.
// Start `npm run build` and `npm run preview -- --port 4180` first.
// Run: node tests/browser/mode-isolation.cjs
// Use an installed playwright/playwright-core, or set PLAYWRIGHT_MODULE to its
// absolute module path. CHROMIUM_EXECUTABLE optionally selects a local browser.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const output = path.resolve('artifacts.local/mode-isolation')
fs.mkdirSync(output, { recursive: true })

async function run() {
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
      const page = await browser.newPage({
        viewport: { width, height },
        hasTouch: width < 660,
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (['warning', 'error'].includes(m.type())) errors.push(m.text())
      })
      const arch = page.locator('#architecture-mode'),
        workflow = page.locator('#workflow-mode')
      const button = (name) => page.getByRole('button', { name, exact: true })
      const phase = (value) =>
        page.waitForFunction(
          (value) =>
            document.querySelector('.workflow-explorer').dataset.phase ===
            value,
          value,
        )
      const ready = (name) =>
        page.waitForFunction(
          (name) =>
            !!document.querySelector(
              `#architecture-mode .node-card[aria-label="${name}"]:enabled`,
            ) && !document.querySelector('.breadcrumbs button').disabled,
          name,
        )
      const enter = async (name, child) => {
        await arch.getByRole('button', { name, exact: true }).click()
        await button('Explore inside ' + name).click()
        await ready(child)
      }
      const view = (scope) =>
        scope.locator('.react-flow__viewport').getAttribute('style')
      const snapshot = async (scope) => ({
        view: await view(scope),
        nodes: await scope
          .locator('.react-flow__node')
          .evaluateAll((es) =>
            es.map((e) => [e.dataset.id, e.style.transform]),
          ),
        selection: await scope
          .locator('.node-card[aria-pressed="true"]')
          .allTextContents(),
      })
      const isolation = async () => {
        const result = await page.evaluate(() => {
          const hidden = document.querySelector(
            '.mode-panel[aria-hidden="true"]',
          )
          const visible = document.querySelector(
            '.mode-panel[aria-hidden="false"]',
          )
          const exposed = [...hidden.querySelectorAll('*')].filter((e) =>
            e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
          )
          const focus = document.activeElement
          hidden.querySelector('button')?.focus()
          const blockedFocus = document.activeElement === focus
          const hits = []
          for (let y = 70; y < innerHeight; y += 32)
            for (let x = 10; x < innerWidth; x += 32)
              if (
                document.elementFromPoint(x, y)?.closest('.mode-panel') ===
                hidden
              )
                hits.push([x, y])
          return {
            exposed: exposed.length,
            hits,
            blockedFocus,
            inert: hidden.inert,
            hiddenSize: [hidden.clientWidth, hidden.clientHeight],
            visibleSize: [visible.clientWidth, visible.clientHeight],
            activeVisible: visible.checkVisibility({
              checkOpacity: true,
              checkVisibilityCSS: true,
            }),
          }
        })
        assert.equal(
          result.exposed,
          0,
          'inactive descendants must not paint, even with visibility: visible',
        )
        assert.deepEqual(
          result.hits,
          [],
          'inactive content must not intercept pointer/touch hit testing',
        )
        assert.ok(result.blockedFocus && result.inert && result.activeVisible)
        assert.deepEqual(
          result.hiddenSize,
          result.visibleSize,
          'hidden canvas keeps its dimensions',
        )
      }
      const switchTo = async (name) => {
        await button(name).click()
        await isolation()
      }
      const inspect = async (scope, name) => {
        const before = await snapshot(scope)
        const state = await workflow
          .locator('.workflow-explorer')
          .getAttribute('data-phase')
        const info = scope.getByRole('button', {
          name: 'Inspect ' + name,
          exact: true,
        })
        await info.focus()
        await page.keyboard.press('Enter')
        await page.getByRole('dialog', { name, exact: true }).waitFor()
        await page.keyboard.press('Escape')
        await page.getByRole('dialog').waitFor({ state: 'detached' })
        assert.deepEqual(await snapshot(scope), before)
        assert.equal(
          await workflow
            .locator('.workflow-explorer')
            .getAttribute('data-phase'),
          state,
        )
        assert.ok(await info.evaluate((e) => document.activeElement === e))
      }
      const gestures = async (scope, other) => {
        const inactive = await snapshot(other),
          before = await view(scope)
        const start = await scope.locator('.react-flow').evaluate((el) => {
          const b = el.getBoundingClientRect()
          for (let y = b.top + 40; y < b.bottom - 50; y += 30)
            for (let x = b.left + 25; x < b.right - 50; x += 30) {
              const hit = document.elementFromPoint(x, y)
              if (hit?.classList.contains('react-flow__pane')) return { x, y }
            }
          throw new Error('No empty canvas for pan')
        })
        await page.mouse.move(start.x, start.y)
        await page.mouse.down()
        await page.mouse.move(start.x + 25, start.y + 20, { steps: 5 })
        await page.mouse.up()
        assert.notEqual(await view(scope), before, 'active canvas pans')
        const panned = await view(scope)
        await page.mouse.move(start.x, start.y)
        await page.mouse.wheel(0, -10)
        await page.waitForTimeout(300)
        assert.notEqual(await view(scope), panned, 'active canvas zooms')
        assert.deepEqual(
          await snapshot(other),
          inactive,
          'inactive canvas ignores gestures',
        )
        if (width < 660) await page.touchscreen.tap(start.x, start.y)
        await isolation()
      }
      await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
      await page.evaluate(() => {
        window.exposureFrames = []
        const sample = () => {
          const hidden = document.querySelector(
            '.mode-panel[aria-hidden="true"]',
          )
          if (
            [
              ...hidden.querySelectorAll('.react-flow__node, .signal, .legend'),
            ].some((el) =>
              el.checkVisibility({
                checkOpacity: true,
                checkVisibilityCSS: true,
              }),
            )
          )
            window.exposureFrames.push(performance.now())
          requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      await ready('Clients')
      await enter('Clients', 'Web app')
      await arch.getByRole('button', { name: 'Web app', exact: true }).click()
      const saved = await snapshot(arch),
        crumbs = await arch.locator('.breadcrumbs').innerText()
      // Retain actual DOM references: state restoration must not be a remount.
      await page.evaluate(() => {
        window.archNode = document.querySelector(
          '#architecture-mode .react-flow__node',
        )
      })
      await switchTo('Workflow Explorer')
      await phase('selecting')
      await switchTo('Architecture Explorer')
      assert.deepEqual(await snapshot(arch), saved)
      for (const reduced of [false, true]) {
        await page.emulateMedia({
          reducedMotion: reduced ? 'reduce' : 'no-preference',
        })
        for (const id of ['upload-image', 'open-document']) {
          await switchTo('Workflow Explorer')
          await workflow.getByRole('combobox').selectOption(id)
          await phase('preview')
          await page.waitForFunction(
            () => !!document.querySelector('#workflow-mode .signal'),
          )
          await page.evaluate(() => {
            window.workflowNode = document.querySelector(
              '#workflow-mode .react-flow__node',
            )
          })
          const initial = await snapshot(workflow)
          await switchTo('Architecture Explorer')
          assert.deepEqual(await snapshot(arch), saved)
          assert.equal(await arch.locator('.breadcrumbs').innerText(), crumbs)
          if (id === 'open-document' && !reduced) {
            await page.screenshot({
              path: path.join(output, `${width}-after.png`),
            })
            // Pixel proof: clipping the already hidden subtree must change no pixels.
            const before = await page.screenshot()
            await workflow.evaluate((el) => {
              el.style.clipPath = 'inset(100%)'
            })
            assert.ok(
              before.equals(await page.screenshot()),
              'hidden workflow contributes no rendered pixels',
            )
            await workflow.evaluate((el) => {
              el.style.clipPath = ''
            })
          }
          await switchTo('Workflow Explorer')
          assert.deepEqual(await snapshot(workflow), initial)
          await button('Start').click()
          await phase('waiting')
          const progress = await workflow.getByRole('status').innerText()
          for (let i = 0; i < 4; i++) {
            await switchTo('Architecture Explorer')
            assert.deepEqual(await snapshot(arch), saved)
            await switchTo('Workflow Explorer')
            assert.deepEqual(await snapshot(workflow), initial)
            assert.equal(await workflow.getByRole('combobox').inputValue(), id)
            assert.equal(
              await workflow.getByRole('status').innerText(),
              progress,
            )
            await phase('waiting')
          }
          assert.ok(
            await page.evaluate(
              () =>
                window.archNode.isConnected && window.workflowNode.isConnected,
            ),
          )
          await button('Next').click()
          await phase('animating')
          await page.evaluate(() => {
            window.staleDot = document.querySelector('#workflow-mode .traveler')
          })
          await switchTo('Architecture Explorer')
          assert.deepEqual(await snapshot(arch), saved)
          await page.evaluate(() =>
            window.staleDot.dispatchEvent(
              new Event('animationend', { bubbles: true }),
            ),
          )
          await switchTo('Workflow Explorer')
          await phase('paused')
          await page.waitForTimeout(800)
          await phase('paused')
          assert.equal(await workflow.locator('.traveler').count(), 0)
          assert.equal(
            await workflow.locator('[data-state="completed"]').count(),
            1,
          )
          await button('Next').click()
          await phase('waiting')
          assert.equal(
            await workflow.locator('[data-state="completed"]').count(),
            2,
          )
          await inspect(
            workflow,
            id === 'upload-image' ? 'Processing' : 'Documents',
          )
        }
      }
      await gestures(workflow, arch)
      await switchTo('Architecture Explorer')
      assert.deepEqual(await snapshot(arch), saved)
      await gestures(arch, workflow)
      const moved = await snapshot(arch)
      await switchTo('Workflow Explorer')
      await switchTo('Architecture Explorer')
      assert.deepEqual(await snapshot(arch), moved)
      await arch.locator('.breadcrumbs button').first().click()
      await ready('Clients')
      await enter('Cloud', 'Asset services')
      await enter('Asset services', 'Processing')
      await inspect(arch, 'Processing')
      await isolation()
      assert.deepEqual(
        await page.evaluate(() => window.exposureFrames),
        [],
        'no frame exposes inactive nodes, edges, or overlays',
      )
      assert.deepEqual(errors, [], 'no console warnings/errors')
      console.log(
        `PASS ${width}x${height}: effective visibility, pixels, mounted state, progress, cancellation, gestures, Inspector, reduced motion`,
      )
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
