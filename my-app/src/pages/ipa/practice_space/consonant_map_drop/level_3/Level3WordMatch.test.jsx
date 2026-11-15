import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import Level3 from './Level3WordMatch.jsx'

afterEach(cleanup)
const key = {"psychology": "p", "lamb": "b", "two": "t", "Wednesday": "d", "chemistry": "k", "ghost": "g", "phone": "f", "view": "v", "theory": "θ", "those": "ð", "city": "s", "xylophone": "z", "chef": "ʃ", "genre": "ʒ", "question": "tʃ", "giant": "dʒ", "mnemonic": "m", "knee": "n", "who": "h", "write": "ɹ", "university": "j", "one": "w", "llama": "l", "singer": "ŋ"}
it('shows the complete consonant chart and grades all 24 matches from the supplied key', () => {
  render(<Level3 />)
  const firstTarget = screen.getByRole('combobox', { name: 'Match word to /p/', exact: true })
  expect(within(firstTarget).getAllByRole('option')).toHaveLength(25)
  expect(screen.getByRole('columnheader', { name: 'Bilabial' })).toBeInTheDocument()
  expect(screen.getByText('ŋ', { selector: 'span' })).toBeInTheDocument()
  for (const [word, symbol] of Object.entries(key)) {
    const target = screen.getByRole('combobox', { name: `Match word to /${symbol}/`, exact: true })
    choose(within(target).getByRole('option', { name: word, exact: true }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Check chart' }))
  expect(screen.getByRole('status')).toHaveTextContent('24/24 (100%)')
  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
}, 15000)
it('accepts dropdown selection and reverses a wrong placement with Undo', () => {
  render(<Level3 />)
  const target = screen.getByRole('combobox', { name: 'Match word to /w/', exact: true })
  const option = within(target).getByRole('option', { name: 'write', exact: true })
  choose(option)
  expect(target).toHaveValue(option.value)
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(target).toHaveValue('')
  expect(within(target).getByRole('option', { name: 'write', exact: true })).toBeInTheDocument()
})

function choose(option) {
  fireEvent.change(option.closest('select'), { target: { value: option.value } })
}

it('keeps long word selections inside the dropdown without duplicate captions', () => {
  render(<Level3 />)
  const target = screen.getByRole('combobox', { name: 'Match word to /p/', exact: true })
  choose(within(target).getByRole('option', { name: 'psychology', exact: true }))
  expect(within(target).getByRole('option', { name: 'psychology', exact: true }).selected).toBe(true)
  expect(screen.queryByText('psychology', { selector: 'span' })).not.toBeInTheDocument()
})
