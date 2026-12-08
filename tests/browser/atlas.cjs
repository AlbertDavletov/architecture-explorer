// Run against npm run build + npm run preview. No browser dependency added.
// Set PLAYWRIGHT_MODULE and CHROMIUM_EXECUTABLE to your installed Playwright/Chromium.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const workflows = ['upload-image', 'open-document', 'save-changes'].map((id) =>
  JSON.parse(fs.readFileSync(`src/workflows/${id}.json`, 'utf8')),
)
const folder = 'artifacts.local/atlas'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  const results = []
  try {
    const sizes = process.env.ATLAS_QUICK
      ? [[1440, 900]]
      : [
          [1440, 900],
          [1024, 768],
          [390, 844],
          [320, 480],
        ]
    for (const [width, height] of sizes) {
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: width < 700,
        ...(width === 1440
          ? { recordVideo: { dir: folder + '/video', size: { width, height } } }
          : {}),
      })
      const page = await context.newPage(),
        errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (['warning', 'error'].includes(m.type())) errors.push(m.text())
      })
      const button = (name) => page.getByRole('button', { name, exact: true })
      const phase = (value) =>
        page.waitForFunction(
          (value) =>
            document.querySelector('.atlas-app').dataset.phase === value,
          value,
        )
      const view = () =>
        page.locator('.react-flow__viewport').getAttribute('style')
      const positions = () =>
        page
          .locator('.react-flow__node')
          .evaluateAll((es) => es.map((e) => [e.dataset.id, e.style.transform]))
      const screenshot = (name) =>
        page.screenshot({ path: `${folder}/${width}-${name}.png` })
      const choose = async (id) => {
        await page.getByRole('combobox').selectOption(id)
        await phase(id ? 'preview' : 'overview')
      }
      const reveal = async (locator) => {
        for (let i = 0; i < 12; i++) {
          const box = await locator.boundingBox(),
            c = await page.locator('.atlas-canvas').boundingBox()
          if (
            box.x >= c.x + 2 &&
            box.x + box.width < c.x + c.width - 2 &&
            box.y > c.y + 52 &&
            box.y + box.height < c.y + c.height - 36
          )
            return
          const dx = Math.max(
            -c.width * 0.4,
            Math.min(c.width * 0.4, c.x + c.width / 2 - box.x - box.width / 2),
          )
          const dy = Math.max(
            -c.height * 0.4,
            Math.min(
              c.height * 0.4,
              c.y + c.height / 2 - box.y - box.height / 2,
            ),
          )
          const start = await page.evaluate((c) => {
            for (let y = c.y + 55; y < c.y + c.height - 35; y += 20)
              for (let x = c.x + 20; x < c.x + c.width - 20; x += 20)
                if (
                  document
                    .elementFromPoint(x, y)
                    ?.classList.contains('react-flow__pane')
                )
                  return { x, y }
            throw Error('No pan surface')
          }, c)
          await page.mouse.move(start.x, start.y)
          await page.mouse.down()
          await page.mouse.move(start.x + dx, start.y + dy, { steps: 10 })
          await page.mouse.up()
        }
        throw Error('Unable to reveal component')
      }
      await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
      await page.locator('.atlas-node').first().waitFor()
      assert.equal(await page.locator('.atlas-node').count(), 15)
      assert.equal(await page.locator('.traveler').count(), 0)
      const geometry = await positions(),
        camera = await view()
      await screenshot('overview')
      // A retained DOM marker also detects accidental React Flow remounts.
      await page
        .locator('.react-flow')
        .evaluate((el) => (el.dataset.browserIdentity = 'shared'))
      for (const workflow of workflows) {
        await choose(workflow.id)
        assert.equal(
          await page.locator('.artifact-state').count(),
          workflow.id === 'upload-image' ? 1 : 0,
        )
        assert.deepEqual(await positions(), geometry)
        assert.equal(await view(), camera)
        assert.equal(
          await page
            .locator('.react-flow')
            .getAttribute('data-browser-identity'),
          'shared',
        )
        assert.equal(await page.locator('.atlas-node').count(), 15)
        assert.ok((await page.locator('.atlas-node.dimmed').count()) > 0)
        assert.equal(
          await page.locator('.workflow-steps li').count(),
          workflow.steps.length,
        )
        await screenshot(workflow.id + '-preview')
        for (let i = 0; i < workflow.steps.length; i++) {
          await button(i ? 'Next' : 'Start').click()
          await phase('animating')
          assert.equal(await page.locator('.traveler').count(), 1)
          const active = page.locator('.signal.current')
          assert.equal(await active.count(), 1)
          assert.ok(
            (await active.getAttribute('class')).includes(
              workflow.steps[i].kind,
            ),
          )
          assert.deepEqual(
            (
              await page
                .locator('.atlas-node.current')
                .evaluateAll((es) =>
                  es.map((e) => e.closest('[data-id]').dataset.id),
                )
            ).sort(),
            [workflow.steps[i].from, workflow.steps[i].to].sort(),
          )
          if (i === 0 && workflow.id === 'upload-image')
            await screenshot('upload-active')
          await phase(i === workflow.steps.length - 1 ? 'completed' : 'waiting')
          assert.equal(await page.locator('.traveler').count(), 0)
          assert.equal(
            await page
              .locator('.workflow-steps li[data-state=completed]')
              .count(),
            i + 1,
          )
          assert.equal(await view(), camera)
          assert.deepEqual(await positions(), geometry)
          if (workflow.id === 'upload-image') {
            const artifact = page.locator('.artifact-state')
            assert.equal(
              await artifact.getAttribute('data-completed'),
              String(i + 1),
            )
            const state = await artifact.textContent()
            assert.ok(state.includes('Application shell'))
            if (i >= 1) assert.ok(state.includes('Application shell, Uploads'))
            if (i >= 2)
              assert.ok(
                state.includes('Preview') && state.includes('Processing'),
              )
            if (i >= 3) assert.ok(state.includes('Referenced by Catalog'))
            if (i === 4)
              assert.ok(state.includes('Processing, Application shell'))
          }
          if (workflow.id === 'upload-image' && i === 2)
            await screenshot('artifact-state')
        }
        console.log(`${width}x${height}: completed ${workflow.id}`)
      }
      await button('Replay').click()
      await phase('animating')
      await choose('upload-image')
      await page.waitForTimeout(2300)
      assert.equal(
        await page.locator('.atlas-app').getAttribute('data-phase'),
        'preview',
      )
      assert.equal(await page.locator('[data-state=completed]').count(), 0)
      assert.equal(await page.locator('.traveler').count(), 0)
      assert.equal(
        await page.locator('.artifact-state').getAttribute('data-completed'),
        '0',
      )
      await button('Start').click()
      await phase('waiting')
      const card = button('Application shell')
      await reveal(card)
      const beforeInspector = await view()
      await card.click()
      await page.getByRole('dialog').waitFor()
      assert.ok(
        await page.getByRole('dialog').getByText('In Upload an image').count(),
      )
      await screenshot('inspector')
      await page.keyboard.press('Escape')
      assert.equal(await page.getByRole('dialog').count(), 0)
      assert.equal(await view(), beforeInspector)
      assert.deepEqual(await positions(), geometry)
      assert.equal(await page.locator('[data-state=completed]').count(), 1)
      assert.equal(
        await card.evaluate((el) => document.activeElement === el),
        true,
      )
      const c = await page.locator('.atlas-canvas').boundingBox()
      await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2)
      await page.mouse.wheel(0, 180)
      await page.waitForTimeout(400)
      assert.notEqual(await view(), beforeInspector)
      await reveal(button('Catalog')) // ordinary pan reaches distant regions even on small screens
      const panned = await view()
      await choose('open-document')
      assert.equal(await view(), panned)
      await screenshot('panned-open-document')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      for (const workflow of workflows) {
        await choose(workflow.id)
        for (let i = 0; i < workflow.steps.length; i++) {
          await button(i ? 'Next' : 'Start').click()
          await phase('animating')
          assert.equal(await page.locator('.traveler.reduced').count(), 1)
          assert.equal(
            await page
              .locator('.traveler')
              .evaluate((el) => getComputedStyle(el).animationName),
            'none',
          )
          await phase(i === workflow.steps.length - 1 ? 'completed' : 'waiting')
        }
      }
      assert.deepEqual(errors, [])
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      )
      results.push({
        width,
        height,
        workflows: 3,
        reducedMotionWorkflows: 3,
        components: 15,
        errors,
      })
      const video = page.video()
      await context.close()
      if (video)
        fs.copyFileSync(await video.path(), folder + '/atlas-demo.webm')
      console.log(
        `${width}x${height}: camera, Inspector, cancellation, pan/zoom and reduced motion passed`,
      )
    }
    fs.writeFileSync(
      folder + '/browser-results.json',
      JSON.stringify(results, null, 2),
    )
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
