import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Activity from './Activity2_ConsonantMapDrop.jsx'

vi.mock('./level_1/Level1ConsonantPlacement.jsx', () => ({ default: ({ onComplete }) => <><button onClick={() => onComplete(17, 25, 90, false)}>Finish 17</button><button onClick={() => onComplete(18, 25, 100, false)}>Finish 18</button></> }))
vi.mock('./level_2/Level2CompleteChart.jsx', () => ({ default: ({ onComplete }) => <><button onClick={() => onComplete(28, 40, 110, false)}>Finish 28</button><button onClick={() => onComplete(29, 40, 120, false)}>Finish 29</button></> }))
vi.mock('./level_3/Level3WordMatch.jsx', () => ({ default: ({ onComplete }) => <button onClick={() => onComplete(24, 24, 130, true)}>Finish words</button> }))
beforeEach(() => {
  const saved = new Map()
  vi.stubGlobal('localStorage', { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })
it('requires at least 70 percent at each stage, summarizes results, and resets unlocks on a new visit', () => {
  render(<Activity />)
  const next = screen.getByRole('option', { name: 'Level 2: Complete the Chart' })
  const last = screen.getByRole('option', { name: 'Level 3: Match Words' })
  expect(next).toBeDisabled()
  expect(last).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Finish 17' }))
  expect(next).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Finish 18' }))
  expect(next).toBeEnabled()
  expect(last).toBeDisabled()
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: '1' } })
  fireEvent.click(screen.getByRole('button', { name: 'Finish 28' }))
  expect(last).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Finish 29' }))
  expect(last).toBeEnabled()
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: '2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Finish words' }))
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: 'summary' } })
  expect(screen.getByRole('heading', { name: 'Consonant Map Drop: Overall Summary' })).toBeInTheDocument()
  expect(screen.getByText('Overall grade: 71/89 (80%)')).toBeInTheDocument()
  expect(screen.getByText('Total time: 5:50')).toBeInTheDocument()
  expect(within(screen.getByRole('row', { name: /Level 2: Complete the Chart/ })).getByText('29/40')).toBeInTheDocument()
  cleanup()
  render(<Activity />)
  expect(screen.getByRole('option', { name: 'Level 2: Complete the Chart' })).toBeDisabled()
  expect(screen.getByRole('option', { name: 'Level 3: Match Words' })).toBeDisabled()
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: 'summary' } })
  expect(screen.getByText('Total time: 5:50')).toBeInTheDocument()
})
it('does not skip the first level when stored progress is incomplete', () => {
  window.localStorage.setItem('consonant-map-drop-passing-results', JSON.stringify({ 1: { score: 40, total: 40 } }))
  render(<Activity />)
  expect(screen.getByRole('option', { name: 'Level 2: Complete the Chart' })).toBeDisabled()
  expect(screen.getByRole('option', { name: 'Level 3: Match Words' })).toBeDisabled()
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: 'summary' } })
  expect(screen.getByText('Complete all three levels to see your overall grade.')).toBeInTheDocument()
})

it('ignores saved passing scores until the preceding levels are passed this visit', () => {
  window.localStorage.setItem('consonant-map-drop-passing-results', JSON.stringify({
    0: { score: 18, total: 25 }, 1: { score: 28, total: 40 },
  }))
  render(<Activity />)
  expect(screen.getByRole('option', { name: 'Level 2: Complete the Chart' })).toBeDisabled()
  expect(screen.getByRole('option', { name: 'Level 3: Match Words' })).toBeDisabled()
})

it('blocks attempts to select locked levels directly', () => {
  render(<Activity />)
  const picker = screen.getByRole('combobox', { name: 'Consonant Map Drop levels' })
  fireEvent.change(picker, { target: { value: '1' } })
  expect(picker).toHaveValue('0')
  expect(screen.queryByRole('button', { name: 'Finish 28' })).not.toBeInTheDocument()
  fireEvent.change(picker, { target: { value: '2' } })
  expect(picker).toHaveValue('0')
  expect(screen.queryByRole('button', { name: 'Finish words' })).not.toBeInTheDocument()
})
