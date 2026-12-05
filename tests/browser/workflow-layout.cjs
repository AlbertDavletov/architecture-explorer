// Production Chromium check. Same PLAYWRIGHT_MODULE / CHROMIUM_EXECUTABLE /
// DEMO_URL setup as mode-isolation.cjs. Run after npm run build + preview.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict'),
  fs = require('node:fs')
const workflows = ['upload-image', 'open-document', 'save-changes'].map((id) =>
  JSON.parse(fs.readFileSync(`src/workflows/${id}.json`, 'utf8')),
)
const folder = 'artifacts.local/v1.1'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  const results = []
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
        }),
        errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (['warning', 'error'].includes(m.type())) errors.push(m.text())
      })
      const flow = page.locator('#workflow-mode'),
        arch = page.locator('#architecture-mode')
      const button = (name) => page.getByRole('button', { name, exact: true })
      const phase = (value) =>
        page.waitForFunction(
          (value) =>
            document.querySelector('.workflow-explorer').dataset.phase ===
            value,
          value,
        )
      const view = () =>
        flow.locator('.react-flow__viewport').getAttribute('style')
      const positions = () =>
        flow
          .locator('.react-flow__node')
          .evaluateAll((es) => es.map((e) => [e.dataset.id, e.style.transform]))
      const reveal = async (locator) => {
        for (let i = 0; i < 10; i++) {
          const box = await locator.boundingBox(),
            canvas = await flow.locator('.workflow-canvas').boundingBox()
          if (
            box.x >= canvas.x + 2 &&
            box.x + box.width <= canvas.x + canvas.width - 2 &&
            box.y >= canvas.y + 32 &&
            box.y + box.height <= canvas.y + canvas.height - 36
          )
            return
          const dx = Math.max(
              -canvas.width * 0.5,
              Math.min(
                canvas.width * 0.5,
                canvas.x + canvas.width / 2 - box.x - box.width / 2,
              ),
            ),
            dy = Math.max(
              -canvas.height * 0.5,
              Math.min(
                canvas.height * 0.5,
                canvas.y + canvas.height / 2 - box.y - box.height / 2,
              ),
            )
          const start = await page.evaluate((c) => {
            for (let y = c.y + 38; y < c.y + c.height - 35; y += 25)
              for (let x = c.x + 20; x < c.x + c.width - 20; x += 25)
                if (
                  document
                    .elementFromPoint(x, y)
                    ?.classList.contains('react-flow__pane')
                )
                  return { x, y }
            throw new Error('No pan surface')
          }, canvas)
          await page.mouse.move(start.x, start.y)
          await page.mouse.down()
          await page.mouse.move(start.x + dx, start.y + dy, { steps: 6 })
          await page.mouse.up()
        }
        throw new Error('Participant not accessible by panning')
      }
      await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
      await button('Clients').click()
      await button('Explore inside Clients').click()
      await page.waitForFunction(
        () =>
          !!document.querySelector(
            '#architecture-mode .node-card[aria-label="Web app"]:enabled',
          ) &&
          !document.querySelector('#architecture-mode .breadcrumbs button')
            .disabled,
      )
      const architectureView = await arch
        .locator('.react-flow__viewport')
        .getAttribute('style')
      await button('Workflow Explorer').click()
      for (const workflow of workflows) {
        await flow.getByRole('combobox').selectOption(workflow.id)
        await phase('preview')
        await page.waitForFunction(
          () => !!document.querySelector('#workflow-mode .signal'),
        )
        const ids = [...new Set(workflow.steps.flatMap((s) => [s.from, s.to]))]
        assert.deepEqual(
          (await positions()).map(([id]) => id).sort(),
          ids.sort(),
        )
        assert.equal(
          await flow.locator('.signal').count(),
          new Set(
            workflow.steps.map((s) => JSON.stringify([s.from, s.kind, s.to])),
          ).size,
        )
        assert.equal(
          await flow.locator('.workflow-steps li').count(),
          workflow.steps.length,
        )
        await page.screenshot({
          path: `${folder}/final-${width}-${workflow.id}.png`,
        })
        const fixed = await positions(),
          camera = await view()
        if (width >= 1024)
          for (const id of ids) {
            const box = await flow
              .locator('.react-flow__node')
              .evaluateAll((es) =>
                es.map((e) => ({
                  id: e.dataset.id,
                  box: e.getBoundingClientRect().toJSON(),
                })),
              )
            const node = box.find((n) => n.id === id).box,
              canvas = await flow.locator('.workflow-canvas').boundingBox()
            assert.ok(
              node.x >= canvas.x &&
                node.y >= canvas.y + 30 &&
                node.right <= canvas.x + canvas.width &&
                node.bottom <= canvas.y + canvas.height - 35,
              'complete initial desktop framing',
            )
          }
        await button('Start').click()
        for (let i = 0; i < workflow.steps.length; i++) {
          await phase('animating')
          assert.equal(await flow.locator('.traveler').count(), 1)
          assert.deepEqual(await positions(), fixed)
          assert.equal(await view(), camera)
          assert.ok(await button('Next').isDisabled())
          const edgeId = JSON.stringify([
            workflow.steps[i].from,
            workflow.steps[i].kind,
            workflow.steps[i].to,
          ])
          assert.equal(
            await flow
              .locator('.react-flow__edge:has(.traveler)')
              .getAttribute('data-id'),
            edgeId,
          )
          // Check the real rendered direction, not just logical edge metadata.
          const direction = await page.evaluate((step) => {
            const edge = [
              ...document.querySelectorAll('#workflow-mode .react-flow__edge'),
            ].find(
              (e) =>
                e.dataset.id ===
                JSON.stringify([step.from, step.kind, step.to]),
            )
            const path = edge.querySelector('.signal-visual > path'),
              reverse =
                getComputedStyle(edge.querySelector('.traveler'))
                  .animationDirection === 'reverse'
            const length = path.getTotalLength(),
              matrix = path.getScreenCTM()
            const ends = [
              path.getPointAtLength(reverse ? length : 0),
              path.getPointAtLength(reverse ? 0 : length),
            ].map((p) => new DOMPoint(p.x, p.y).matrixTransform(matrix))
            return ends.map((p, i) => {
              const node = [
                ...document.querySelectorAll(
                  '#workflow-mode .react-flow__node',
                ),
              ]
                .find((e) => e.dataset.id === (i ? step.to : step.from))
                .getBoundingClientRect()
              return (
                p.x >= node.left - 1 &&
                p.x <= node.right + 1 &&
                p.y >= node.top - 1 &&
                p.y <= node.bottom + 1 &&
                Math.min(
                  Math.abs(p.x - node.left),
                  Math.abs(p.x - node.right),
                  Math.abs(p.y - node.top),
                  Math.abs(p.y - node.bottom),
                ) < 1
              )
            })
          }, workflow.steps[i])
          assert.deepEqual(direction, [true, true])
          if (i === 1) {
            // Resizing never rearranges participants or mutates the logical step.
            await page.setViewportSize({
              width: width + 16,
              height: height + 20,
            })
            assert.deepEqual(await positions(), fixed)
            assert.equal(await view(), camera)
            await page.setViewportSize({ width, height })
          }
          await phase(i === workflow.steps.length - 1 ? 'completed' : 'waiting')
          assert.equal(await flow.locator('.traveler').count(), 0)
          assert.equal(
            await flow
              .locator('.react-flow__node:has(.arriving)')
              .getAttribute('data-id'),
            workflow.steps[i].to,
          )
          assert.equal(
            await flow.locator('[data-state="completed"]').count(),
            i + 1,
          )
          assert.deepEqual(await positions(), fixed)
          assert.equal(await view(), camera)
          await page.waitForTimeout(460)
          assert.equal(await flow.locator('.arriving').count(), 0)
          if (i < workflow.steps.length - 1) await button('Next').click()
        }
        await button('Replay').click()
        await phase('waiting')
        assert.deepEqual(await positions(), fixed)
        assert.equal(await view(), camera)
        await button('Architecture Explorer').click()
        assert.equal(
          await arch.locator('.react-flow__viewport').getAttribute('style'),
          architectureView,
        )
        assert.equal(
          await flow
            .locator('.react-flow__node')
            .first()
            .evaluate((e) =>
              e.checkVisibility({
                checkOpacity: true,
                checkVisibilityCSS: true,
              }),
            ),
          false,
        )
        await button('Workflow Explorer').click()
        await phase('waiting')
        assert.equal(await view(), camera)
        // Every participant can be reached with ordinary pan on mobile.
        if (width < 660)
          for (const id of ids)
            await reveal(
              flow.locator(`.react-flow__node[data-id="${id}"] .node-card`),
            )
        const name =
          workflow.id === 'upload-image'
            ? 'Processing'
            : workflow.id === 'open-document'
              ? 'Documents'
              : 'Notifications'
        const info = flow.getByRole('button', {
          name: 'Inspect ' + name,
          exact: true,
        })
        await reveal(info)
        const inspectedView = await view()
        await info.click()
        await page.getByRole('dialog', { name, exact: true }).waitFor()
        await page.keyboard.press('Escape')
        assert.equal(await view(), inspectedView)
        await phase('waiting')
        assert.equal(
          await flow.getByRole('status').innerText(),
          '1 / ' + workflow.steps.length,
        )
        results.push({
          width,
          height,
          workflow: workflow.id,
          steps: workflow.steps.length,
          participants: ids.length,
        })
        console.log(
          'PASS',
          width,
          workflow.id,
          'all steps, direction, arrival, stable camera/layout, resize, Replay, Inspector, accessible participants',
        )
      }
      assert.deepEqual(errors, [])
      await page.close()
    }
    fs.writeFileSync(
      `${folder}/browser-results.json`,
      JSON.stringify(results, null, 2),
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
