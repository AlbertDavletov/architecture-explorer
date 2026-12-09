const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
      [320, 480],
    ])
      for (const theme of ['light', 'dark']) {
        const p = await browser.newPage({
            viewport: { width, height },
            reducedMotion: 'reduce',
          }),
          errors = [],
          button = (name) => p.getByRole('button', { name, exact: true })
        p.on('pageerror', (e) => errors.push(e.message))
        p.on('console', (m) => {
          if (['error', 'warning'].includes(m.type())) errors.push(m.text())
        })
        await p.goto('http://127.0.0.1:4180')
        await button('3D').click()
        if (theme === 'dark') await button('Use dark theme').click()
        if (width >= 1024) {
          const city = await p.locator('.atlas-isometric>g').boundingBox(),
            surface = await p.locator('.atlas-isometric').boundingBox()
          assert.ok(
            city.x >= surface.x &&
              city.y >= surface.y &&
              city.x + city.width <= surface.x + surface.width &&
              city.y + city.height <= surface.y + surface.height,
            'Complete desktop city fits',
          )
        }
        assert.equal(await p.locator('.city-building[role=button]').count(), 15)
        assert.equal(await p.locator('.atlas-isometric .atlas-node').count(), 0)
        await p
          .locator('.city-building[data-component-id=shell] .city-roof')
          .click()
        await p
          .getByRole('complementary', { name: 'Component details' })
          .getByRole('heading', { name: 'Application shell', exact: true })
          .waitFor()
        const ui = button('Interface')
        await ui.focus()
        await p.keyboard.press('Enter')
        await p
          .getByRole('complementary', { name: 'Component details' })
          .getByRole('heading', { name: 'Interface', exact: true })
          .waitFor()
        await button('Close component details').click()
        assert.ok(await ui.evaluate((e) => e === document.activeElement))
        await p.getByRole('combobox').selectOption('upload-image')
        for (let i = 0; i < 5; i++) {
          await button(i ? 'Next' : 'Start').click()
          await p.waitForFunction(() =>
            ['waiting', 'completed'].includes(
              document.querySelector('main').dataset.phase,
            ),
          )
        }
        const findings = await p.evaluate(() => {
          const es = [
              ...document.querySelectorAll(
                '.city-name,.city-district-name,.city-artifacts .artifact-marker',
              ),
            ],
            rects = es.map((e) => e.getBoundingClientRect()),
            collisions = []
          for (let i = 0; i < es.length; i++)
            for (let j = i + 1; j < es.length; j++) {
              const a = rects[i],
                b = rects[j]
              if (
                a.left < b.right &&
                a.right > b.left &&
                a.top < b.bottom &&
                a.bottom > b.top
              )
                collisions.push([es[i].textContent, es[j].textContent])
            }
          // Check the rendered chip row, including the two chips owned by shell.
          for (const group of document.querySelectorAll('.city-artifacts')) {
            const owner = group.dataset.markerOwner
            const plate = group.parentNode
              .querySelector('.city-nameplate')
              .getBoundingClientRect()
            const row = group.querySelector('.artifact-markers')
            const chips = [...row.children].map((e) =>
              e.getBoundingClientRect(),
            )
            const scale = group.getScreenCTM().d
            const gap = (chips[0].top - plate.bottom) / scale
            if (
              gap < 2 ||
              gap > 6 ||
              Math.abs(
                chips[0].left + chips.at(-1).right - plate.left - plate.right,
              ) > 1 ||
              chips.some((chip) => Math.abs(chip.top - chips[0].top) > 1)
            )
              collisions.push([owner, 'detached marker row'])
            for (const neighbor of document.querySelectorAll(
              '.city-building',
            )) {
              if (neighbor.dataset.buildingId === owner) continue
              const b = neighbor.getBoundingClientRect()
              if (
                chips.some(
                  (a) =>
                    a.left < b.right &&
                    a.right > b.left &&
                    a.top < b.bottom &&
                    a.bottom > b.top,
                )
              )
                collisions.push([owner, neighbor.dataset.buildingId])
            }
          }
          const pathCollisions = []
          for (const path of document.querySelectorAll(
            '.city-connections .signal-visual>path:first-child',
          )) {
            const matrix = path.getScreenCTM(),
              length = path.getTotalLength()
            for (let t = 0; t <= length; t += 2) {
              const local = path.getPointAtLength(t),
                p = new DOMPoint(local.x, local.y).matrixTransform(matrix)
              const index = rects.findIndex(
                (r) =>
                  p.x > r.left &&
                  p.x < r.right &&
                  p.y > r.top &&
                  p.y < r.bottom,
              )
              if (index >= 0) {
                pathCollisions.push(es[index].textContent)
                break
              }
            }
          }
          return {
            collisions,
            pathCollisions,
            markers: [
              ...document.querySelectorAll('.city-artifacts .artifact-marker'),
            ].map((e) => ({
              id: e.dataset.locationId,
              owner: e.closest('[data-marker-owner]').dataset.markerOwner,
              form: e.dataset.form,
              font:
                (parseFloat(getComputedStyle(e).fontSize) *
                  e.getBoundingClientRect().height) /
                e.offsetHeight,
            })),
          }
        })
        assert.deepEqual(findings.collisions, [])
        assert.deepEqual(findings.pathCollisions, [])
        assert.equal(findings.markers.length, 5)
        assert.ok(findings.markers.every((m) => m.font >= 10.4))
        assert.deepEqual(
          Object.fromEntries(findings.markers.map((m) => [m.id, m.owner])),
          {
            original: 'shell',
            uploaded: 'uploads',
            preview: 'processing',
            'catalog-reference': 'catalog',
            'client-preview': 'shell',
          },
        )
        assert.deepEqual(errors, [])
        console.log(
          `${width}x${height} ${theme}: bounds, building access, label/marker clearance and all route samples passed`,
        )
        await p.close()
      }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
