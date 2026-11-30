import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import IPAKeyboard from './IPAKeyboard.jsx'

function getEditor() {
  return screen.getByRole('textbox', { name: /ipa transcription editor/i })
}

function getKey(symbol) {
  return screen.getByRole('button', { name: `Insert IPA symbol ${symbol}` })
}

function tapKey(element) {
  fireEvent.pointerDown(element, { pointerType: 'touch' })
  fireEvent.pointerUp(element, { pointerType: 'touch' })
}

function placeCaret(editor, offset) {
  editor.focus()
  const range = document.createRange()
  range.setStart(editor.firstChild, offset)
  range.collapse(true)
  const selection = window.getSelection()
  selection.removeAllRanges()
  selection.addRange(range)
  fireEvent.pointerUp(editor)
}

const formatState = { bold: false, italic: false, underline: false }

beforeEach(() => {
  Object.keys(formatState).forEach((format) => { formatState[format] = false })
  document.queryCommandState = vi.fn((command) => formatState[command] ?? false)
  document.execCommand = vi.fn((command) => {
    if (command in formatState) formatState[command] = !formatState[command]
    return true
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('IPA keyboard touch input', () => {
  it('switches among the consonant, vowel, and diacritic symbol tabs', async () => {
    const user = userEvent.setup()
    render(<IPAKeyboard />)

    const tabs = screen.getByRole('group', { name: 'IPA symbol categories' })
    const consonants = screen.getByRole('button', { name: 'Consonants' })
    const vowels = screen.getByRole('button', { name: 'Vowels' })
    const diacritics = screen.getByRole('button', { name: 'Diacritics' })
    expect(tabs).toContainElement(consonants)
    expect(consonants).toHaveAttribute('aria-pressed', 'true')

    await user.click(vowels)
    expect(vowels).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.ipa-keyboard-group-active')).toHaveTextContent('Vowels')

    await user.click(diacritics)
    expect(diacritics).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.ipa-keyboard-group-active')).toHaveTextContent('Diacritics & Transcription')
  })

  it('inserts a tapped symbol without focusing the editor', () => {
    render(<IPAKeyboard />)
    const editor = getEditor()
    const focus = vi.spyOn(editor, 'focus')

    tapKey(getKey('ʃ'))

    expect(editor).toHaveTextContent('ʃ')
    expect(focus).not.toHaveBeenCalled()
    expect(document.activeElement).not.toBe(editor)
  })

  it('keeps rapid touch insertions in order without focusing the editor', () => {
    render(<IPAKeyboard />)

    for (const symbol of ['ʃ', 'ə', 'ŋ']) tapKey(getKey(symbol))

    expect(getEditor()).toHaveTextContent('ʃəŋ')
  })

  it('inserts after a saved cursor position even after the editor blurs', () => {
    render(<IPAKeyboard />)
    const editor = getEditor()
    editor.textContent = 'mn'
    placeCaret(editor, 1)
    editor.blur()

    tapKey(getKey('ɑ'))
    tapKey(getKey('ŋ'))

    expect(editor).toHaveTextContent('mɑŋn')
    expect(document.activeElement).not.toBe(editor)
  })

  it('preserves active formatting for touch-inserted symbols', async () => {
    const user = userEvent.setup()
    render(<IPAKeyboard />)
    const editor = getEditor()
    await user.click(screen.getByRole('button', { name: 'Bold selected text' }))
    editor.blur()

    tapKey(getKey('ʒ'))

    expect(editor.querySelector('strong')).toHaveTextContent('ʒ')
  })

  it('does not re-focus an editor that is already focused', () => {
    render(<IPAKeyboard />)
    const editor = getEditor()
    editor.focus()
    const focus = vi.spyOn(editor, 'focus')

    tapKey(getKey('k'))

    expect(editor).toHaveTextContent('k')
    expect(focus).not.toHaveBeenCalled()
  })

  it('uses preventScroll when a mouse key tap needs to focus the editor', () => {
    render(<IPAKeyboard />)
    const editor = getEditor()
    const focus = vi.spyOn(editor, 'focus')

    fireEvent.pointerDown(getKey('s'), { pointerType: 'mouse' })

    expect(editor).toHaveTextContent('s')
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  })

  it('keeps typing at the position of previous touch insertions', async () => {
    const user = userEvent.setup()
    render(<IPAKeyboard />)
    const editor = getEditor()

    tapKey(getKey('p'))
    tapKey(getKey('b'))
    await user.click(getKey('t'))

    expect(editor).toHaveTextContent('pbt')
  })
})
