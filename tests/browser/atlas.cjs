// Run against npm run build + npm run preview. No browser dependency added.
// Set PLAYWRIGHT_MODULE and CHROMIUM_EXECUTABLE to your installed Playwright/Chromium.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const workflows = ['upload-image', 'open-document', 'save-changes'].map((id) =>
  JSON.parse(fs.readFileSync(`src/workflows/${id}.json`, 'utf8')),
)
const folder = 'artifacts.local/atlas-v1.3'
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
      const markers = () =>
        page
          .locator('.artifact-marker')
          .evaluateAll((es) =>
            es
              .map((e) => [
                e.dataset.locationId,
                e.dataset.form,
                e.closest('.react-flow__node').dataset.id,
              ])
              .sort(),
          )
      const initialMarkers = [['original', 'content', 'shell']]
      const artifactFrames = [
        initialMarkers,
        initialMarkers,
        [...initialMarkers, ['uploaded', 'content', 'uploads']],
        [
          ...initialMarkers,
          ['uploaded', 'content', 'uploads'],
          ['preview', 'content', 'processing'],
        ],
        [
          ...initialMarkers,
          ['uploaded', 'content', 'uploads'],
          ['preview', 'content', 'processing'],
          ['catalog-reference', 'reference', 'catalog'],
        ],
        [
          ...initialMarkers,
          ['uploaded', 'content', 'uploads'],
          ['preview', 'content', 'processing'],
          ['catalog-reference', 'reference', 'catalog'],
          ['client-preview', 'content', 'shell'],
        ],
      ].map((frame) => [...frame].sort())
      const screenshot = (name) =>
        page.screenshot({ path: `${folder}/${width}-${name}.png` })
      const choose = async (id) => {
        await page.getByRole('combobox').selectOption(id)
        await phase(id ? 'preview' : 'overview')
      }
      const reveal = async (locator) => {
        for (let i = 0; i < 12; i++) {
          const box = await locator.boundingBox(),
            c = await page.locator('.atlas-flow').boundingBox()
          if (
            box.x >= c.x + 2 &&
            box.x + box.width < c.x + c.width - 2 &&
            box.y > c.y + 4 &&
            box.y + box.height < c.y + c.height - 4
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
            for (let y = c.y + 8; y < c.y + c.height - 8; y += 20)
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
      assert.equal(await page.locator('.signal').count(), 0)
      assert.deepEqual(await markers(), [])
      assert.equal(await page.getByRole('combobox').inputValue(), '')
      const chromeBounds = await page.evaluate(() => {
        const flow = document
            .querySelector('.atlas-flow')
            .getBoundingClientRect(),
          caption = document
            .querySelector('.atlas-map-caption')
            .getBoundingClientRect(),
          legend = document
            .querySelector('.atlas-legend-bar')
            .getBoundingClientRect()
        return {
          captionClear: caption.bottom <= flow.top,
          legendClear: legend.top >= flow.bottom,
        }
      })
      assert.deepEqual(chromeBounds, { captionClear: true, legendClear: true })
      const geometry = await positions(),
        camera = await view()
      const entry = await button('Application shell').boundingBox(),
        map = await page.locator('.atlas-flow').boundingBox()
      assert.ok(
        entry.y >= map.y && entry.y + entry.height <= map.y + map.height,
        'initial entry card must fit the short canvas',
      )
      await screenshot('overview')
      // A retained DOM marker also detects accidental React Flow remounts.
      await page
        .locator('.react-flow')
        .evaluate((el) => (el.dataset.browserIdentity = 'shared'))
      for (const workflow of workflows) {
        await choose(workflow.id)
        const expectedEdges = [
          ...new Set(
            workflow.steps.map((s) => JSON.stringify([s.from, s.kind, s.to])),
          ),
        ].sort()
        assert.deepEqual(
          await page
            .locator('.react-flow__edge')
            .evaluateAll((es) => es.map((e) => e.dataset.id).sort()),
          expectedEdges,
        )
        assert.deepEqual(
          await markers(),
          workflow.id === 'upload-image' ? initialMarkers : [],
        )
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
          await page.locator('.atlas-steps li').count(),
          workflow.steps.length,
        )
        await screenshot(workflow.id + '-preview')
        for (let i = 0; i < workflow.steps.length; i++) {
          await button(i ? 'Next' : 'Start').click()
          await phase('animating')
          if (workflow.id === 'upload-image')
            assert.deepEqual(await markers(), artifactFrames[i])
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
          assert.equal(
            await page
              .locator('.atlas-steps .step-description')
              .evaluate((el) => getComputedStyle(el).display),
            'block',
            'active description remains available on mobile',
          )
          assert.equal(await page.locator('.traveler').count(), 0)
          assert.equal(
            await page.locator('.atlas-steps li[data-state=completed]').count(),
            i + 1,
          )
          assert.equal(await view(), camera)
          assert.deepEqual(await positions(), geometry)
          if (workflow.id === 'upload-image') {
            assert.deepEqual(await markers(), artifactFrames[i + 1])
            const collisions = await page
              .locator('.artifact-marker')
              .evaluateAll(
                (es) =>
                  es.filter((e) => {
                    const m = e.getBoundingClientRect(),
                      card = e
                        .closest('.react-flow__node')
                        .querySelector('.atlas-node'),
                      b = card.getBoundingClientRect(),
                      context = card
                        .querySelector('small')
                        .getBoundingClientRect()
                    return (
                      m.left < b.left ||
                      m.right > b.right ||
                      m.bottom > b.bottom ||
                      m.top < context.bottom
                    )
                  }).length,
              )
            assert.equal(
              collisions,
              0,
              'markers must not overlap names/context or leave the card',
            )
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
          if (workflow.id === 'upload-image' && [0, 1, 4].includes(i))
            await screenshot(
              ['before-copy', 'after-copy', null, null, 'final-artifacts'][i],
            )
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
      await phase('animating')
      await button('Clear workflow').click()
      await phase('overview')
      await page.waitForTimeout(2200)
      assert.equal(
        await page
          .locator(
            '.signal,.artifact-marker,.atlas-node.dimmed,.atlas-node.current,.atlas-node.done',
          )
          .count(),
        0,
      )
      assert.deepEqual(await positions(), geometry)
      assert.equal(await view(), camera)
      assert.equal(
        await page
          .getByRole('combobox')
          .evaluate((el) => document.activeElement === el),
        true,
      )
      await screenshot('cleared')
      await choose('upload-image')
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
      assert.equal(await card.getAttribute('aria-pressed'), 'false')
      const c = await page.locator('.atlas-canvas').boundingBox()
      await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2)
      await page.mouse.wheel(0, 180)
      await page.waitForTimeout(400)
      assert.notEqual(await view(), beforeInspector)
      await reveal(button('Catalog')) // ordinary pan reaches distant regions even on small screens
      await reveal(button('Processing'))
      const inspectView = await view()
      await button('Processing').click()
      await page.getByRole('dialog', { name: 'Processing' }).waitFor()
      assert.ok(
        await page
          .getByRole('dialog')
          .getByText('Loom Media Team (fictional)')
          .count(),
      )
      if (width >= 700) {
        const a = await button('Processing').boundingBox(),
          b = await page.getByRole('dialog').boundingBox()
        assert.ok(
          a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y,
          'Inspector should avoid selected card when room exists',
        )
      }
      await screenshot('processing-inspector')
      await page.keyboard.press('Escape')
      assert.equal(await view(), inspectView)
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
      await choose('upload-image')
      for (let i = 0; i < 5; i++) {
        await button(i ? 'Next' : 'Start').click()
        await phase(i === 4 ? 'completed' : 'waiting')
      }
      const themeView = await view(),
        themeMarkers = await markers()
      await button('Use dark theme').click()
      assert.equal(
        await page.locator('.atlas-app').getAttribute('data-theme'),
        'dark',
      )
      assert.equal(await view(), themeView)
      assert.deepEqual(await markers(), themeMarkers)
      assert.equal(
        await page
          .locator('.artifact-marker.reference')
          .evaluate((el) => getComputedStyle(el).borderTopStyle),
        'dashed',
      )
      await screenshot('dark')
      await reveal(button('Processing'))
      await button('Processing').click()
      assert.equal(
        await page
          .getByRole('dialog')
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        'rgb(32, 46, 62)',
      )
      await screenshot('dark-inspector')
      await page.keyboard.press('Escape')
      await button('Use light theme').click()
      assert.deepEqual(errors, [])
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      )
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollHeight <= innerHeight,
        ),
        true,
        'the storyboard must fit short screens',
      )
      results.push({
        width,
        height,
        workflows: 3,
        reducedMotionWorkflows: 3,
        components: 15,
        themes: ['light', 'dark'],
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
