const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      }),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) errors.push(m.text())
    })
    await page.goto(process.env.DEMO_URL || 'http://127.0.0.1:4180')
    await page.getByRole('button', { name: '3D', exact: true }).click()
    const surface = page.locator('.atlas-isometric'),
      read = async () => JSON.parse(await surface.getAttribute('data-view')),
      home = await read(),
      rect = await surface.boundingBox(),
      cdp = await page.context().newCDPSession(page)
    const touch = (type, points) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y, id]) => ({
          x,
          y,
          id,
          radiusX: 2,
          radiusY: 2,
          force: 1,
        })),
      })
    const start = await page.evaluate((r) => {
        for (let y = r.y + 30; y < r.y + r.height - 30; y += 20)
          for (let x = r.x + 40; x < r.x + r.width - 160; x += 20) {
            const el = document.elementFromPoint(x, y)
            if (
              el?.closest('.atlas-isometric') &&
              !el.closest('foreignObject, [role=button]')
            )
              return { x, y }
          }
        throw Error('No empty touch surface')
      }, rect),
      { x, y } = start
    await touch('touchStart', [[x, y, 1]])
    await touch('touchMove', [[x + 55, y - 20, 1]])
    await touch('touchEnd', [])
    await page.waitForTimeout(100)
    const panned = await read()
    assert.ok(Math.abs(panned.x - home.x) > 30)
    await touch('touchStart', [
      [x, y, 1],
      [x + 100, y, 2],
    ])
    await touch('touchMove', [
      [x - 20, y, 1],
      [x + 130, y, 2],
    ])
    await touch('touchEnd', [])
    await page.waitForTimeout(100)
    assert.ok((await read()).zoom > panned.zoom)
    await page.getByRole('button', { name: 'Overview', exact: true }).click()
    const framed = await read(),
      city = await page.locator('.atlas-isometric>g').boundingBox()
    assert.ok(
      framed.zoom < home.zoom,
      'Explicit Overview fits the full city on mobile',
    )
    assert.ok(city.x >= rect.x && city.x + city.width <= rect.x + rect.width)
    await surface.focus()
    await page.keyboard.press('Home')
    assert.deepEqual(await read(), framed)
    await page.getByRole('combobox').selectOption('upload-image')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.waitForFunction(() =>
      document.querySelector('.atlas-isometric .traveler'),
    )
    const traveler = page.locator('.atlas-isometric .traveler'),
      before = await traveler.evaluate(
        (e) => getComputedStyle(e).offsetDistance,
      )
    await page.waitForTimeout(150)
    const after = await traveler.evaluate(
      (e) => getComputedStyle(e).offsetDistance,
    )
    assert.notEqual(before, after)
    assert.equal(await page.locator('.traveler').count(), 1)
    assert.deepEqual(errors, [])
    console.log(
      'Touch drag, two-finger pinch, Overview and actual SVG signal movement passed; console clean.',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
