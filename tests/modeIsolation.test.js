import { afterEach, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// Vitest stubs CSS imports; read the production stylesheet from the project root.
const css = readFileSync('src/style.css', 'utf8')

afterEach(() => {
  document.body.replaceChildren()
  document.head.querySelector('[data-mode-test]')?.remove()
})

it('hides the whole inactive panel even when descendants explicitly restore visibility', () => {
  const style = document.createElement('style')
  style.dataset.modeTest = ''
  style.textContent = css
  document.head.append(style)
  const panel = document.createElement('div')
  panel.className = 'mode-panel'
  panel.setAttribute('aria-hidden', 'true')
  // React Flow sets these on its measured nodes. Inherited visibility alone
  // cannot hide them; opacity must apply to the ancestor's composited subtree.
  const node = document.createElement('div')
  node.style.cssText = 'visibility: visible; opacity: 1; pointer-events: all'
  panel.append(node)
  document.body.append(panel)
  for (let i = 0; i < 4; i++) {
    panel.setAttribute('aria-hidden', 'true')
    expect(getComputedStyle(node).visibility).toBe('visible')
    expect(getComputedStyle(node).opacity).toBe('1')
    expect(getComputedStyle(panel).opacity).toBe('0')
    expect(getComputedStyle(panel).pointerEvents).toBe('none')
    expect(getComputedStyle(panel).display).not.toBe('none')
    panel.setAttribute('aria-hidden', 'false')
    expect(getComputedStyle(panel).opacity).not.toBe('0')
    expect(panel.firstChild).toBe(node)
  }
})
