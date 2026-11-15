import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import Level2 from './Level2CompleteChart.jsx'
import { consonantSlots, pulmonicColumns, pulmonicRows } from '../chartData.js'

afterEach(() => { cleanup(); vi.useRealTimers() })
it('provides typed choices in each cell and supports clearing and undo', () => {
  render(<Level2 />)
  expect(screen.getAllByRole('combobox')).toHaveLength(40)
  const column = screen.getByRole('combobox', { name: 'Column 1', exact: true })
  const symbol = screen.getByRole('combobox', { name: 'Row 1, column 1, position 1', exact: true })
  expect(column).toHaveValue('')
  expect(within(symbol).queryByRole('option', { name: 'Bilabial' })).not.toBeInTheDocument()
  choose(within(column).getByRole('option', { name: 'Bilabial' }))
  const value = column.value
  expect(within(screen.getByRole('combobox', { name: 'Column 2', exact: true })).queryByRole('option', { name: 'Bilabial' })).not.toBeInTheDocument()
  fireEvent.change(column, { target: { value: '' } })
  expect(column).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(column).toHaveValue(value)
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(column).toHaveValue('')
  expect(screen.getByRole('button', { name: 'Check chart' })).toBeDisabled()
})
it('grades all 15 headings and 25 consonant placements', () => {
  render(<Level2 />)
  for (const [i, label] of pulmonicColumns.entries()) {
    choose(within(screen.getByRole('combobox', { name: `Column ${i + 1}`, exact: true })).getByRole('option', { name: label, exact: true }))
  }
  for (const [i, [label]] of pulmonicRows.entries()) {
    choose(within(screen.getByRole('combobox', { name: `Row ${i + 1}`, exact: true })).getByRole('option', { name: label, exact: true }))
  }
  for (const { symbol, row, column, position } of consonantSlots) {
    choose(within(screen.getByRole('combobox', { name: `Row ${row + 1}, column ${column + 1}, position ${position + 1}`, exact: true })).getAllByRole('option', { name: symbol, exact: true })[0])
  }
  fireEvent.click(screen.getByRole('button', { name: 'Check chart' }))
  expect(screen.getByRole('status')).toHaveTextContent('40/40 (100%)')
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(screen.getByRole('combobox', { name: 'Column 1', exact: true })).toHaveValue('')
}, 20000)
it('reviews missing headings and symbols after timeout', () => {
  vi.useFakeTimers()
  render(<Level2 />)
  expect(screen.getByRole('timer')).toHaveTextContent('6:00')
  act(() => vi.advanceTimersByTime(180000))
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(screen.getByRole('timer')).toHaveTextContent('3:00')
  act(() => vi.advanceTimersByTime(180000))
  expect(screen.getByRole('status')).toHaveTextContent('Time’s up. Score: 0/40')
  expect(screen.getByText('Bilabial — Column 1')).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'Column 1', exact: true })).toBeDisabled()
})

function choose(option) {
  fireEvent.change(option.closest('select'), { target: { value: option.value } })
}
