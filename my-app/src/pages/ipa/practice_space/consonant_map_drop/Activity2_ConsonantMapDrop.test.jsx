import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import ConsonantMapDrop from './Activity2_ConsonantMapDrop.jsx'

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals() })
const answers = [
  ['Oral Stop', 'Bilabial', ['p', 'b']], ['Oral Stop', 'Alveolar', ['t', 'd']], ['Oral Stop', 'Velar', ['k', 'g']],
  ['Fricative', 'Labiodental', ['f', 'v']], ['Fricative', 'Interdental', ['θ', 'ð']], ['Fricative', 'Alveolar', ['s', 'z']], ['Fricative', 'Alveopalatal', ['ʃ', 'ʒ']], ['Fricative', 'Glottal', ['h']],
  ['Affricate', 'Alveopalatal', ['tʃ', 'dʒ']], ['Nasal', 'Bilabial', ['m']], ['Nasal', 'Alveolar', ['n']], ['Nasal', 'Velar', ['ŋ']],
  ['Retroflex Approximant', 'Alveolar', ['ɹ']], ['Glides', 'Bilabial', ['w']], ['Glides', 'Palatal', ['j']], ['Glides', 'Velar', ['w']], ['Lateral Approximant', 'Alveolar', ['l']],
]
it('starts with a blank chart and grades all consonants including both w positions', () => {
  render(<ConsonantMapDrop />)
  expect(screen.queryByRole('combobox', { name: 'Consonant bank' })).not.toBeInTheDocument()
  const first = screen.getByRole('combobox', { name: 'Oral Stop, Bilabial, position 1' })
  expect(within(first).getAllByRole('option')).toHaveLength(26)
  expect(screen.getByRole('timer')).toHaveTextContent('6:00')
  expect(screen.getByRole('button', { name: 'Check chart' })).toBeDisabled()
  for (const [manner, place, symbols] of answers) {
    symbols.forEach((symbol, i) => {
      const target = screen.getByRole('combobox', { name: `${manner}, ${place}, position ${i + 1}`, exact: true })
      choose(within(target).getAllByRole('option', { name: symbol, exact: true })[0])
    })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Check chart' }))
  expect(screen.getByRole('status')).toHaveTextContent('25/25 (100%)')
  expect(screen.getByRole('option', { name: 'Level 2: Complete the Chart' })).toBeEnabled()
  expect(screen.getByRole('option', { name: 'Level 3: Match Words' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(within(first).getAllByRole('option')).toHaveLength(26)
  expect(first).toHaveValue('')
  expect(screen.getByRole('timer')).toHaveTextContent('6:00')
}, 15000)
it('supports choosing, replacing, clearing, and undoing answers directly in each cell', () => {
  render(<ConsonantMapDrop />)
  const target = screen.getByRole('combobox', { name: 'Oral Stop, Bilabial, position 1' })
  const other = screen.getByRole('combobox', { name: 'Oral Stop, Bilabial, position 2' })
  const p = within(target).getByRole('option', { name: 'p', exact: true }).value
  const b = within(target).getByRole('option', { name: 'b', exact: true }).value
  fireEvent.change(target, { target: { value: p } })
  expect(target).toHaveValue(p)
  expect(within(other).queryByRole('option', { name: 'p', exact: true })).not.toBeInTheDocument()
  fireEvent.change(target, { target: { value: b } })
  expect(target).toHaveValue(b)
  expect(within(other).getByRole('option', { name: 'p', exact: true })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(target).toHaveValue(p)
  fireEvent.change(target, { target: { value: '' } })
  expect(target).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(target).toHaveValue(p)
})
it('expires after six minutes and reviews missing and misplaced consonants', () => {
  vi.useFakeTimers()
  render(<ConsonantMapDrop />)
  const target = screen.getByRole('combobox', { name: 'Oral Stop, Bilabial, position 1' })
  choose(within(target).getByRole('option', { name: 'b', exact: true }))
  act(() => vi.advanceTimersByTime(359000))
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  act(() => vi.advanceTimersByTime(1000))
  expect(screen.getByRole('status')).toHaveTextContent('Time’s up. Score: 0/25')
  expect(target).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  expect(screen.getByText('p — Oral Stop, Bilabial, position 1')).toBeInTheDocument()
})

it('preserves level attempts and pauses timers when switching levels', () => {

  vi.useFakeTimers()
  render(<ConsonantMapDrop />)
  const target = screen.getByRole('combobox', { name: 'Oral Stop, Bilabial, position 1' })
  const p = within(target).getByRole('option', { name: 'p', exact: true }).value
  fireEvent.change(target, { target: { value: p } })
  act(() => vi.advanceTimersByTime(10000))
  for (const [manner, place, symbols] of answers) {
    symbols.forEach((symbol, i) => {
      const cell = screen.getByRole('combobox', { name: `${manner}, ${place}, position ${i + 1}`, exact: true })
      choose(within(cell).getAllByRole('option', { name: symbol, exact: true })[0])
    })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Check chart' }))
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: '1' } })
  expect(screen.getByRole('timer')).toHaveTextContent('6:00')
  act(() => vi.advanceTimersByTime(20000))
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: 'summary' } })
  expect(screen.queryByRole('timer')).not.toBeInTheDocument()
  fireEvent.change(screen.getByRole('combobox', { name: 'Consonant Map Drop levels' }), { target: { value: '0' } })
  expect(screen.getByRole('timer')).toHaveTextContent('5:50')
  expect(screen.getByRole('combobox', { name: 'Oral Stop, Bilabial, position 1' })).toHaveValue(p)
}, 15000)

function choose(option) {
  fireEvent.change(option.closest('select'), { target: { value: option.value } })
}
