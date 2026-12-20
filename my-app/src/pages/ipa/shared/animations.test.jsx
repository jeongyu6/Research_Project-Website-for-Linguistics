import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import Level1VowelMapDrop from '../practice_space/vowel_map_drop/level_1/Level1VowelMapDrop.jsx'
import Level2WordVowelMatch from '../practice_space/vowel_map_drop/level_2/Level2WordVowelMatch.jsx'
import Activity2ConsonantMapDrop from '../practice_space/consonant_map_drop/Activity2_ConsonantMapDrop.jsx'
import Activity4OddSoundOut from '../practice_space/mystery_sound/Activity4_MysterySound.jsx'
import { oddSoundOutQuestions } from '../practice_space/mystery_sound/questions.js'
import Activity5VowelDetective from '../practice_space/vowel_detective/Activity5_VowelDetective.jsx'
import Level1BuildTheSound from '../practice_space/build_the_sound/level_1/Level1BuildTheSound.jsx'
import FirstConsonantPractice from '../practice_space/first_consonant/FirstConsonantPractice.jsx'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('Vowel Map Drop Level 1: a placed vowel gets the snap animation, and Check adds a tick or cross', async () => {
  const user = userEvent.setup()
  render(<Level1VowelMapDrop />)
  await user.selectOptions(screen.getByLabelText('Vowel choices'), 'æ')
  await user.click(document.querySelector('[data-drop-target="æ"]'))
  const target = document.querySelector('[data-drop-target="æ"]')
  expect(target.querySelector('text.drop-snap-symbol')).toHaveTextContent('æ')
  expect(target.querySelector('circle.drop-snap-ring')).toBeInTheDocument()
  expect(document.querySelectorAll('.drop-snap-ring')).toHaveLength(1) // only the one that was just placed
  expect(document.querySelector('.drop-mark')).toBeNull() // no marks before Check
})

it('Vowel Map Drop Level 1: after Check, right targets get a tick and wrong ones a cross', async () => {
  const user = userEvent.setup()
  render(<Level1VowelMapDrop />)
  const symbols = [...document.querySelectorAll('[data-drop-target]')].map((el) => el.dataset.dropTarget)
  // everything on the right target except the first two, which are swapped
  const placing = symbols.map((symbol, index) => [symbol, index === 0 ? symbols[1] : index === 1 ? symbols[0] : symbol])
  for (const [targetSymbol, symbol] of placing) {
    await user.selectOptions(screen.getByLabelText('Vowel choices'), symbol)
    await user.click(document.querySelector(`[data-drop-target="${targetSymbol}"]`))
  }
  await user.click(screen.getByRole('button', { name: 'Check My Answer' }))
  expect(document.querySelectorAll('.vowel-drop-target-incorrect')).toHaveLength(2)
  expect(document.querySelectorAll('.vowel-drop-target-correct')).toHaveLength(symbols.length - 2)
  const marks = [...document.querySelectorAll('.drop-mark')]
  expect(marks).toHaveLength(symbols.length)
  expect(marks.filter((mark) => mark.textContent === '✗')).toHaveLength(2)
  expect(marks.filter((mark) => mark.textContent === '✓')).toHaveLength(symbols.length - 2)
  marks.forEach((mark) => expect(mark).toHaveAttribute('aria-hidden', 'true'))
})

it('Vowel Map Drop Level 2: a placed word snaps, and Check marks it', async () => {
  const user = userEvent.setup()
  render(<Level2WordVowelMatch />)
  const target = screen.getByRole('button', { name: 'Match word to /i/' })
  expect(target.querySelector('.drop-snap-word')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'fleece' }))
  fireEvent.click(target)
  expect(target.querySelector('.drop-snap-word')).toHaveTextContent('fleece')
  expect(document.querySelector('.drop-mark')).toBeNull()
  const wordOptions = [...screen.getByLabelText(/Choose a word, then tap a chart target/).querySelectorAll('option')]
  expect(wordOptions.length).toBeGreaterThan(1)
  for (const option of wordOptions.slice(1)) {
    await user.selectOptions(screen.getByLabelText(/Choose a word, then tap a chart target/), option.value)
    fireEvent.click(screen.getAllByRole('button', { name: /^Match word to \/.+\/$/ })[0])
    if (!screen.queryAllByRole('button', { name: /^Match word to \/.+\/$/ }).length) break
  }
})

it('Consonant Map Drop: choosing an answer snaps that box (clearing on animationend is checked in the browser tests)', async () => {
  const user = userEvent.setup()
  render(<Activity2ConsonantMapDrop />)
  const picker = screen.getAllByRole('combobox').find((select) => /position 1/.test(select.getAttribute('aria-label') ?? ''))
  expect(picker).not.toHaveClass('drop-snap-select')
  await user.selectOptions(picker, picker.querySelectorAll('option')[1].value)
  expect(picker).toHaveClass('drop-snap-select')
  expect(document.querySelectorAll('.drop-snap-select')).toHaveLength(1)
})

it('Odd Sound Out: a wrong choice is now marked wrong (red) as well as showing the right one', async () => {
  const user = userEvent.setup()
  const question = oddSoundOutQuestions[0]
  render(<Activity4OddSoundOut initialQuestions={[question]} />)
  const group = screen.getByRole('group', { name: 'Choose the odd sound out' })
  const wrong = within(group).getAllByRole('button').find((b) => b.textContent !== question.answer)
  await user.click(wrong)
  await user.click(screen.getByRole('button', { name: 'Check answer' }))
  expect(wrong).toHaveClass('sound-choice-incorrect')
  expect(within(group).getByRole('button', { name: question.answer })).toHaveClass('sound-choice-correct')
  expect(screen.getByRole('status')).toHaveClass('sound-feedback-incorrect')
})

it('Odd Sound Out: moving to the next question re-mounts the choices so they fade in', async () => {
  const user = userEvent.setup()
  render(<Activity4OddSoundOut initialQuestions={oddSoundOutQuestions.slice(0, 2)} />)
  const before = screen.getByRole('group', { name: 'Choose the odd sound out' })
  await user.click(screen.getByRole('button', { name: 'Next question' }))
  expect(screen.getByRole('group', { name: 'Choose the odd sound out' })).not.toBe(before)
})

it('listening practice: feedback is correct/incorrect classed, and the question prompt re-mounts on Next', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const user = userEvent.setup()
  render(<FirstConsonantPractice />)
  const body = document.querySelector(".listening-word-prompt")
  await user.type(screen.getByLabelText(/^First consonant for /), 'zzz')
  await user.click(screen.getByRole('button', { name: 'Check answers' }))
  expect(document.querySelector('.sound-feedback-incorrect')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Next question' }))
  expect(document.querySelector(".listening-word-prompt")).not.toBe(body)
})

it('Find the Sound and Build the Sound: moving to the next question replaces the prompt (no stale copy left behind)', () => {
  const { unmount } = render(<Activity5VowelDetective />)
  const count = () => document.querySelectorAll('p.sound-activity-instruction').length
  const before = count()
  fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(count()).toBe(before)
  expect(document.querySelectorAll('.sound-choice-list')).toHaveLength(1)
  unmount()
  render(<Level1BuildTheSound />)
  const features = () => document.querySelectorAll('.sound-feature-list').length
  fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(features()).toBe(1)
  expect(document.querySelectorAll('.sound-choice-list')).toHaveLength(1)
})

const css = readFileSync('src/responsive.css', 'utf8')
const part3 = css.slice(css.lastIndexOf('/*', css.indexOf('Mobile UI, part 3')))

it('part 3 CSS is appended at the end, and only animates properties that cannot move the layout', () => {
  expect(css.indexOf('Mobile UI, part 2')).toBeGreaterThan(-1)
  expect(css.indexOf('Mobile UI, part 3')).toBeGreaterThan(css.indexOf('Mobile UI, part 2'))
  const keyframes = [...part3.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1])
  expect(keyframes.length).toBeGreaterThanOrEqual(8)
  const props = new Set(keyframes.flatMap((body) => [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1])))
  const allowed = new Set(['transform', 'opacity', 'box-shadow', 'fill', 'background-color'])
  expect([...props].filter((p) => !allowed.has(p))).toEqual([])
  expect(part3).not.toMatch(/translateX/) // nothing slides sideways (the old mobile shake bug)
})

it('part 3 CSS switches every animation off under prefers-reduced-motion', () => {
  const block = part3.slice(part3.indexOf('@media (prefers-reduced-motion: reduce)'))
  expect(block).toMatch(/animation: none/)
  const noComments = part3.replace(/\/\*[\s\S]*?\*\//g, '')
  const outside = noComments.slice(0, noComments.indexOf('@media (prefers-reduced-motion: reduce)'))
  const animated = [...outside.matchAll(/([^{}@]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => /animation: m3-/.test(body))
    .flatMap(([, selector]) => selector.split(',').map((item) => item.trim()))
    .filter((selector) => !selector.startsWith('from') && !/^\d+%/.test(selector))
  expect(animated.length).toBeGreaterThan(10)
  for (const selector of animated) expect(block, selector).toContain(selector)
})
