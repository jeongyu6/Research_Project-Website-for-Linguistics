import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import useCompactChoices from './useCompactChoices.js'

function Workspace() {
  const ref = useCompactChoices()
  return <section ref={ref} aria-label="Practice"><select aria-label="Choices"><option>A</option><option>B</option></select><span className="question-timer">3:00</span></section>
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('uses expanded content height and switches back when the viewport has room', () => {
  vi.stubGlobal('requestAnimationFrame', (callback) => { callback(); return 1 })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    // Compact height fits, but the expanded height still requires the picker.
    return { height: this.hasAttribute('data-compact-choices') ? 300 : 700 }
  })
  vi.stubGlobal('visualViewport', undefined)
  vi.stubGlobal('innerHeight', 600)
  render(<Workspace />)
  const workspace = screen.getByRole('region')
  expect(workspace).toHaveAttribute('data-compact-choices')
  const removeAttribute = vi.spyOn(workspace, 'removeAttribute')
  const toggleAttribute = vi.spyOn(workspace, 'toggleAttribute')
  act(() => window.dispatchEvent(new Event('resize')))
  expect(workspace).toHaveAttribute('data-compact-choices')
  expect(removeAttribute).not.toHaveBeenCalled()
  expect(toggleAttribute).not.toHaveBeenCalled()
  expect(document.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  vi.stubGlobal('innerHeight', 900)
  act(() => window.dispatchEvent(new Event('resize')))
  expect(workspace).not.toHaveAttribute('data-compact-choices')
})

it('also detects horizontal overflow', () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 100 })
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(500)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
  render(<Workspace />)
  expect(screen.getByRole('region')).toHaveAttribute('data-compact-choices')
})

it('keeps the choice layout and selection stable while a control has focus', () => {
  vi.stubGlobal('requestAnimationFrame', (callback) => { callback(); return 1 })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal('visualViewport', undefined)
  vi.stubGlobal('innerHeight', 600)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 700, width: 400 })
  render(<Workspace />)
  const workspace = screen.getByRole('region')
  const picker = screen.getByRole('combobox')
  act(() => { picker.focus(); picker.value = 'B' })
  vi.stubGlobal('innerHeight', 900)
  act(() => window.dispatchEvent(new Event('resize')))
  expect(workspace).toHaveAttribute('data-compact-choices')
  expect(picker).toHaveFocus()
  expect(picker).toHaveValue('B')
  act(() => picker.blur())
  expect(workspace).not.toHaveAttribute('data-compact-choices')
})

it('does not remeasure for countdown updates', async () => {
  const frame = vi.fn((callback) => { callback(); return 1 })
  vi.stubGlobal('requestAnimationFrame', frame)
  vi.stubGlobal('cancelAnimationFrame', () => {})
  render(<Workspace />)
  frame.mockClear()
  await act(async () => { document.querySelector('.question-timer').firstChild.textContent = '2:59' })
  expect(frame).not.toHaveBeenCalled()
})

it('on touch screens ignores address-bar height changes, so the layout does not flip back and forth', () => {
  vi.stubGlobal('requestAnimationFrame', (callback) => { callback(); return 1 })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal('matchMedia', (query) => ({ matches: query === '(pointer: coarse)', media: query }))
  vi.stubGlobal('CSS', { supports: () => true })
  const viewport = { height: 640, addEventListener: () => {}, removeEventListener: () => {} }
  vi.stubGlobal('visualViewport', viewport)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    // The 100svh ruler measures the stable small viewport height.
    if (this.style.height === '100svh') return { height: 640, width: 0 }
    return { height: 700, width: 390 }
  })
  render(<Workspace />)
  const workspace = screen.getByRole('region')
  expect(workspace).toHaveAttribute('data-compact-choices')
  const toggleAttribute = vi.spyOn(workspace, 'toggleAttribute')
  // Address bar hides: the visible height grows past the content height.
  viewport.height = 760
  vi.stubGlobal('innerHeight', 760)
  act(() => window.dispatchEvent(new Event('resize')))
  viewport.height = 640
  vi.stubGlobal('innerHeight', 640)
  act(() => window.dispatchEvent(new Event('resize')))
  expect(toggleAttribute).not.toHaveBeenCalled()
  expect(workspace).toHaveAttribute('data-compact-choices')
  expect(document.querySelector('div[style*="100svh"]')).not.toBeInTheDocument()
})
