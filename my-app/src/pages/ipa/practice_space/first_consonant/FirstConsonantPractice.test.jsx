import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Component from './FirstConsonantPractice.jsx'
import { firstConsonantQuestions as questions } from './questions.js'

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers() })

it('shows one recording and a symbol dropdown with bounded navigation', () => {
  render(<Component />)
  expect(screen.getAllByRole('textbox')).toHaveLength(1)
  expect(screen.getByRole('combobox')).toHaveValue('')
  expect(screen.getByLabelText(`Listen to ${questions[0].word}`)).toHaveAttribute('src', expect.stringContaining(`${questions[0].word}.mp3`))
  expect(screen.getByRole('button', { name: 'Previous question' })).toBeDisabled()
  for (let i = 1; i < questions.length; i++) fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(screen.getByRole('button', { name: 'Next question' })).toBeDisabled()
})

it('preserves selected and typed answers when navigating', () => {
  render(<Component />)
  fireEvent.change(screen.getByRole('combobox'), { target: { value: questions[0].answer } })
  expect(screen.getByRole('textbox')).toHaveValue(questions[0].answer)
  fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: `[${questions[1].answer}]` } })
  fireEvent.click(screen.getByRole('button', { name: 'Previous question' }))
  expect(screen.getByRole('textbox')).toHaveValue(questions[0].answer)
  fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(screen.getByRole('textbox')).toHaveValue(`[${questions[1].answer}]`)
  expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
})

it('scores the whole session, permits review, and clears answers on restart', () => {
  render(<Component />)
  for (let i = 0; i < questions.length; i++) {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: `[${questions[i].answer}]` } })
    fireEvent.click(screen.getByRole('button', { name: 'Check answers' }))
    if (i < questions.length - 1) fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Check answers' }))
  expect(screen.getByRole('status')).toHaveTextContent(`You scored ${questions.length} out of ${questions.length}`)
  expect(screen.getByRole('textbox')).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Previous question' }))
  expect(screen.getByRole('textbox')).toHaveValue(`[${questions[questions.length - 2].answer}]`)
  fireEvent.click(screen.getByRole('button', { name: 'Restart practice' }))
  expect(screen.getByRole('textbox')).toHaveValue('')
  expect(screen.getByRole('timer')).toHaveTextContent('6:00')
})

it('retains the six-minute session timer across questions and locks answers at timeout', () => {
  vi.useFakeTimers()
  render(<Component />)
  act(() => vi.advanceTimersByTime(30000))
  fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(screen.getByRole('timer')).toHaveTextContent('5:30')
  act(() => vi.advanceTimersByTime(330000))
  expect(screen.getByRole('status')).toHaveTextContent('Time’s up!')
  expect(screen.getByRole('textbox')).toBeDisabled()
})

it('keeps dropdown choices, typed answers, navigation, and review in sync', () => {
  render(<Component />)
  const picker = screen.getByRole('combobox')
  fireEvent.change(picker, { target: { value: questions[0].answer } })
  expect(screen.getByRole('textbox')).toHaveValue(questions[0].answer)
  fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(picker).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: 'Previous question' }))
  expect(picker).toHaveValue(questions[0].answer)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'custom' } })
  expect(picker).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: 'Check answers' }))
  expect(screen.getByRole('button', { name: 'Check answers' })).toBeDisabled()
  expect(picker).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Restart practice' }))
  expect(picker).toBeEnabled()
  expect(picker).toHaveValue('')
})

it('checks each question independently and retains feedback when navigating', () => {
  render(<Component />)
  const check = screen.getByRole('button', { name: 'Check answers' })
  for (let i = 0; i < questions.length; i++) {
    expect(check).toBeDisabled()
    const picker = screen.getByRole('combobox')
    expect(picker).toBeEnabled()
    fireEvent.change(picker, { target: { value: questions[i].answer } })
    expect(check).toBeEnabled()
    fireEvent.click(check)
    expect(screen.getByText('Correct', { exact: true })).toBeInTheDocument()
    expect(picker).toBeDisabled()
    if (i < questions.length - 1) {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
    }
  }
  expect(screen.getByRole('status')).toHaveTextContent('You scored 20 out of 20')
  fireEvent.click(screen.getByRole('button', { name: 'Previous question' }))
  expect(screen.getByText('Correct', { exact: true })).toBeInTheDocument()
  expect(screen.getByRole('combobox')).toBeDisabled()
})
it('shows a wrong answer without locking the next question or stopping the timer', () => {
  vi.useFakeTimers()
  render(<Component />)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'wrong' } })
  fireEvent.click(screen.getByRole('button', { name: 'Check answers' }))
  expect(screen.getByText(`Correct answer: [${questions[0].answer}]`)).toBeInTheDocument()
  act(() => vi.advanceTimersByTime(10000))
  expect(screen.getByRole('timer')).toHaveTextContent('5:50')
  fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(screen.getByRole('textbox')).toBeEnabled()
  expect(screen.queryByText(/Correct answer:/)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Previous question' }))
  expect(screen.getByRole('textbox')).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Restart practice' }))
  expect(screen.getByRole('textbox')).toBeEnabled()
  expect(screen.queryByText(/Correct answer:/)).not.toBeInTheDocument()
})
