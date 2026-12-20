import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Level2WordVowelMatch from '../practice_space/vowel_map_drop/level_2/Level2WordVowelMatch.jsx'
import Level1VowelMapDrop from '../practice_space/vowel_map_drop/level_1/Level1VowelMapDrop.jsx'
import FirstConsonantPractice from '../practice_space/first_consonant/FirstConsonantPractice.jsx'
import { firstConsonantQuestions } from '../practice_space/first_consonant/questions.js'
import Consonants from '../sound_listening/Consonants.jsx'
import Vowels from '../sound_listening/Vowels.jsx'

// jsdom has no layout: give one drop target a real-looking box.
function placeBox(element, { left, top, width, height }) {
  element.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top })
}
const pointer = (type, el, x, y, extra = {}) => fireEvent[type](el, { pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y, ...extra })

beforeEach(() => {
  document.elementFromPoint = () => null
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('drags a word chip onto a chart target with a finger (pointer events)', () => {
  render(<Level2WordVowelMatch />)
  const target = screen.getByRole('button', { name: 'Match word to /i/' })
  placeBox(target, { left: 200, top: 300, width: 80, height: 40 })
  const chip = screen.getByRole('button', { name: 'fleece' })
  pointer('pointerDown', chip, 20, 20)
  pointer('pointerMove', chip, 60, 120)
  expect(document.querySelector('.drag-ghost')).toHaveTextContent('fleece')
  pointer('pointerMove', chip, 235, 330) // a near miss still counts: drop zones reach past the box
  expect(target).toHaveClass('drop-target-hover')
  pointer('pointerUp', chip, 235, 330)
  expect(target).toHaveTextContent('fleece')
  expect(document.querySelector('.drag-ghost')).toBeNull()
  expect(screen.queryByRole('button', { name: 'fleece' })).toBeNull()
})

it('a drag released away from every target places nothing', () => {
  render(<Level2WordVowelMatch />)
  const target = screen.getByRole('button', { name: 'Match word to /i/' })
  placeBox(target, { left: 200, top: 300, width: 80, height: 40 })
  const chip = screen.getByRole('button', { name: 'kit' })
  pointer('pointerDown', chip, 20, 20, { pointerType: 'mouse' })
  pointer('pointerMove', chip, 40, 600, { pointerType: 'mouse' })
  pointer('pointerUp', chip, 40, 600, { pointerType: 'mouse' })
  expect(target).toHaveTextContent('Drop word')
  expect(screen.getByRole('button', { name: 'kit' })).toBeInTheDocument()
})

it('a quick tap selects a chip, then tapping a target places it', () => {
  render(<Level2WordVowelMatch />)
  const chip = screen.getByRole('button', { name: 'kit' })
  pointer('pointerDown', chip, 20, 20)
  pointer('pointerUp', chip, 21, 20)
  fireEvent.click(chip)
  expect(chip).toHaveAttribute('aria-pressed', 'true')
  const target = screen.getByRole('button', { name: 'Match word to /ɪ/' })
  fireEvent.click(target)
  expect(target).toHaveTextContent('kit')
})

it('drags a vowel from the Level 1 bank onto its chart target', () => {
  render(<Level1VowelMapDrop />)
  const target = document.querySelector('[data-drop-target="æ"]')
  placeBox(target, { left: 100, top: 400, width: 44, height: 44 })
  const chip = screen.getByRole('button', { name: 'æ', exact: true })
  pointer('pointerDown', chip, 10, 10)
  pointer('pointerMove', chip, 50, 200)
  pointer('pointerMove', chip, 122, 422)
  pointer('pointerUp', chip, 122, 422)
  expect(target).toHaveTextContent('æ')
  expect(screen.getByText('Placed 1 of 14')).toBeInTheDocument()
})

it('shows a playing state on the consonant chart and clears it when the sound ends', async () => {
  const user = userEvent.setup()
  render(<Consonants />)
  await user.click(screen.getByRole('button', { name: 'p, Oral Stop, Bilabial, play recording' }))
  const audio = document.querySelector('.ipa-chart-section audio')
  fireEvent.play(audio)
  const button = screen.getByRole('button', { name: 'p, Oral Stop, Bilabial, playing' })
  expect(button).toHaveClass('pulmonic-symbol-playing')
  expect(document.querySelector('.playing-badge')).toHaveClass('playing-badge-on')
  fireEvent.ended(audio)
  expect(screen.getByRole('button', { name: 'p, Oral Stop, Bilabial, play recording' })).not.toHaveClass('pulmonic-symbol-playing')
  expect(document.querySelector('.playing-badge')).not.toHaveClass('playing-badge-on')
  fireEvent.play(audio)
  fireEvent.error(audio)
  expect(screen.getByRole('button', { name: 'p, Oral Stop, Bilabial, play recording' })).toBeInTheDocument()
})

it('only one sound plays at a time across the charts', async () => {
  const user = userEvent.setup()
  render(<><Vowels /><Consonants /></>)
  await user.click(screen.getByRole('button', { name: 'p, Oral Stop, Bilabial, play recording' }))
  const consonantAudio = document.querySelector('.ipa-chart-section:not(.vowel-listening-section) audio')
  fireEvent.play(consonantAudio)
  Object.defineProperty(consonantAudio, 'paused', { configurable: true, value: false }) // jsdom never really plays
  await user.click(screen.getByRole('button', { name: /^IPA vowel æ, play recording/ }))
  const vowelAudio = document.querySelector('.vowel-listening-section audio')
  const pause = HTMLMediaElement.prototype.pause
  pause.mockClear()
  fireEvent.play(vowelAudio)
  expect(pause.mock.contexts).toContain(consonantAudio)
  expect(pause.mock.contexts).not.toContain(vowelAudio)
  fireEvent.pause(consonantAudio)
  expect(screen.getByRole('button', { name: /^IPA vowel æ, playing/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'p, Oral Stop, Bilabial, play recording' })).toBeInTheDocument()
})

it('marks the listening card as playing while its recording plays', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
  render(<FirstConsonantPractice />)
  const word = firstConsonantQuestions[0].word
  const audio = screen.getByLabelText(`Listen to ${word}`)
  fireEvent.play(audio)
  expect(screen.getByLabelText(`Playing ${word}`).closest('.listening-word-prompt')).toHaveClass('listening-word-prompt-playing')
  fireEvent.pause(audio)
  expect(screen.getByLabelText(`Listen to ${word}`).closest('.listening-word-prompt')).not.toHaveClass('listening-word-prompt-playing')
})
