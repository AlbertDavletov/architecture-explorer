// Review-only material experiment. Candidate B is injected into this browser
// page, never exposed as an application mode or shipped production CSS.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core')
const fs = require('node:fs')
const folder = 'artifacts.local/atlas-v1.5/candidates'
fs.mkdirSync(folder, { recursive: true })
const blueprint = `.city-building :is(.city-roof,.city-front,.city-side){fill-opacity:.28;stroke:var(--city-active);stroke-width:1.35}.city-cornice{stroke:var(--city-active);opacity:.8}.city-building-shadow{opacity:0}.city-grid{opacity:.5}.city-platform{fill-opacity:.55}.city-building.done .city-roof{stroke:var(--city-done)}`
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
  })
  try {
    for (const theme of ['light', 'dark']) {
      const p = await browser.newPage({
          viewport: { width: 1440, height: 900 },
        }),
        button = (name) => p.getByRole('button', { name, exact: true })
      await p.goto('http://127.0.0.1:4180')
      await button('3D').click()
      if (theme === 'dark') await button('Use dark theme').click()
      for (const state of ['overview', 'artifacts']) {
        if (state === 'artifacts') {
          await p.getByRole('combobox').selectOption('upload-image')
          for (let i = 0; i < 5; i++) {
            await button(i ? 'Next' : 'Start').click()
            await p.waitForFunction(() =>
              ['waiting', 'completed'].includes(
                document.querySelector('main').dataset.phase,
              ),
            )
          }
          await p.waitForTimeout(450)
        }
        await p.screenshot({ path: `${folder}/A-${theme}-${state}.png` })
        const style = await p.addStyleTag({ content: blueprint })
        await p.screenshot({ path: `${folder}/B-${theme}-${state}.png` })
        await style.evaluate((e) => e.remove())
      }
      const collisions = await p.locator('.city-name').evaluateAll((es) =>
        es.flatMap((e, i) =>
          es
            .slice(i + 1)
            .filter((f) => {
              const a = e.getBoundingClientRect(),
                b = f.getBoundingClientRect()
              return (
                a.left < b.right &&
                a.right > b.left &&
                a.top < b.bottom &&
                a.bottom > b.top
              )
            })
            .map((f) => [e.textContent, f.textContent]),
        ),
      )
      console.log(
        theme,
        JSON.stringify({
          nameCollisions: collisions,
          view: await p.locator('.atlas-isometric').getAttribute('data-view'),
        }),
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
