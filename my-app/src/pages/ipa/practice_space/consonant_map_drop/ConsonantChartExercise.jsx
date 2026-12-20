import useLevelTime from '../build_the_sound/useLevelTime.js'
import { useState } from 'react'
import QuestionTimer from '../QuestionTimer.jsx'
import FitWordSelect from './FitWordSelect.jsx'
import { consonantSlots, headingSlots, pulmonicColumns, pulmonicRows, shuffle } from './chartData.js'
import { wordAnswers } from './level_3/wordData.js'

const exercises = {
  symbols: consonantSlots,
  headings: [...headingSlots, ...consonantSlots],
  words: consonantSlots.filter(({ symbol, column }) => wordAnswers[symbol] && (symbol !== 'w' || column === 6)).map((slot) => ({ ...slot, answer: wordAnswers[slot.symbol], type: 'word', label: `Match word to /${slot.symbol}/` })),
}
const titles = {
  symbols: 'Level 1: Build the Framework: Match the Labels',
  headings: 'Level 2: Complete the Chart',
  words: 'Level 3: Connect Sounds to Words: Match the Words',
}

export default function ConsonantChartExercise({ mode, active = true, onComplete }) {
  const slots = exercises[mode]
  const allTokens = slots.map(({ answer, type }, index) => ({ id: `tile-${index}`, answer, type }))
  const [tokens, setTokens] = useState(() => shuffle(allTokens))
  const [placements, setPlacements] = useState({})
  const [history, setHistory] = useState([])
  const [checked, setChecked] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [snapId, setSnapId] = useState('')
  const tokenOf = (id) => tokens.find((token) => token.id === id)
  const { elapsedSeconds, resetTime } = useLevelTime(active && !checked)
  const remaining = tokens.filter(({ id }) => !Object.values(placements).includes(id))
  const wrong = slots.filter(({ id, answer }) => tokenOf(placements[id])?.answer !== answer)
  const correctCount = slots.length - wrong.length
  const headingsBlank = mode === 'headings'
  const words = mode === 'words'

  function place(tile, id) {
    const token = tokenOf(tile)
    const slot = slots.find((item) => item.id === id)
    if (checked || !token || !slot || token.type !== slot.type) return
    setHistory((current) => [...current, placements])
    setSnapId(id)
    setPlacements((current) => ({ ...Object.fromEntries(Object.entries(current).filter(([, value]) => value !== tile)), [id]: tile }))
  }

  function finishAttempt(expired = false) {
    if (checked) return
    setTimedOut(expired)
    setChecked(true)
    onComplete?.(correctCount, slots.length, elapsedSeconds(), expired)
  }

  function undo() {
    if (checked || !history.length) return
    setPlacements(history[history.length - 1])
    setHistory((current) => current.slice(0, -1))
  }

  function reset() {
    resetTime()
    setPlacements({}); setHistory([]); setChecked(false); setTimedOut(false); setAttempt((current) => current + 1); setTokens(shuffle(allTokens))
  }

  function targetButton(id, label, placeholder = '＋') {
    const slot = slots.find((item) => item.id === id)
    const answer = tokenOf(placements[id])?.answer
    const choices = tokens.filter((token) => token.type === slot.type && (token.id === placements[id] || remaining.some((item) => item.id === token.id)))
    const Select = words ? FitWordSelect : 'select'
    return <Select className={`consonant-map-target consonant-slot-picker${snapId === id ? ' drop-snap-select' : ''}${checked ? answer === slot.answer ? ' consonant-map-correct' : ' consonant-map-incorrect' : ''}`} aria-label={label} title={answer ?? label} value={placements[id] ?? ''} disabled={checked} onAnimationEnd={() => setSnapId((current) => current === id ? '' : current)} onChange={(event) => {
      if (event.target.value) place(event.target.value, id)
      else {
        setHistory((current) => [...current, placements])
        setPlacements((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)))
      }
    }}>
      <option value="">{placeholder === '＋' ? (headingsBlank ? '—' : '＋') : placeholder}</option>
      {choices.map((token) => <option key={token.id} value={token.id}>{token.answer}</option>)}
    </Select>

  }

  const actions = (
      <div className="consonant-map-actions">
        <button type="button" className="vowel-map-undo-button" disabled={checked || !history.length} onClick={undo}>Undo</button>
        {!checked && <button type="button" className="activity-restart-button" disabled={remaining.length > 0} onClick={() => finishAttempt()}>Check chart</button>}
        <button type="button" className="activity-restart-button" onClick={reset}>{checked ? 'Try again' : 'Reset chart'}</button>
      </div>
  )

  return (
    <section className="consonant-map-activity" aria-labelledby={`consonant-${mode}-title`}>
      <div className="consonant-activity-controls">
      <div className="sound-activity-header">
        <h4 id={`consonant-${mode}-title`}>{titles[mode]}</h4>
        <div className="sound-activity-meta">
          <QuestionTimer key={attempt} questionId={mode} duration={360} paused={checked || !active} onExpire={() => finishAttempt(true)} />
          <span className="sound-activity-progress">Placed {Object.keys(placements).length} of {slots.length}</span>
        </div>
      </div>
      <p className="sound-activity-instruction">{words ? 'Choose the matching word from the dropdown beneath each IPA symbol.' : headingsBlank ? 'Choose the place, manner, and consonant answers directly from the dropdowns inside the chart.' : 'Select a + dropdown in the chart, then choose the consonant for that position.'}</p>
      {mode !== 'symbols' && (words ? <div className="consonant-reminder-actions"><p><strong>Remember:</strong> focus on the sound, not the spelling.</p>{actions}</div> : <p>In paired positions, place voiceless consonants on the left and voiced consonants on the right. Place the two /w/ tiles in the bilabial and velar glide positions.</p>)}
      {!words && <div className="consonant-reminder-actions"><p>To change an answer, choose another option or clear it with the first option. Use Undo to reverse a change.</p>{actions}</div>}
      </div>
      <p className="chart-scroll-hint consonant-map-scroll-hint" aria-hidden="true">Swipe sideways to see the whole chart →</p>
      <div className="consonant-map-table-wrap">
        <table className={`consonant-map-table${words ? ' consonant-word-table' : ''}`}>
          <caption>Canadian English consonants: manner and place of articulation</caption>
          <thead><tr><th scope="col">Manner / Place</th>{pulmonicColumns.map((column, index) => <th scope="col" key={column}>{headingsBlank ? targetButton(`column-${index}`, `Column ${index + 1}`, `Column ${index + 1}`) : column}</th>)}</tr></thead>
          <tbody>{pulmonicRows.map(([manner, cells], row) => <tr key={manner}>
            <th scope="row">{headingsBlank ? targetButton(`row-${row}`, `Row ${row + 1}`, `Row ${row + 1}`) : manner}</th>
            {cells.map((cell, column) => <td key={column} className={cell ? '' : 'consonant-map-empty'}>{cell && <div className="consonant-map-cell">{cell.split(' ').map((symbol, position) => {
              const id = `${row}-${column}-${position}`
              const label = headingsBlank ? `Row ${row + 1}, column ${column + 1}, position ${position + 1}` : `${manner}, ${pulmonicColumns[column]}, position ${position + 1}`
              return <div className="consonant-map-slot" key={id}>
                {words && <span className="ipa-symbol">{symbol}</span>}
                {words ? slots.some((slot) => slot.id === id) && targetButton(id, `Match word to /${symbol}/`, 'Choose…') : targetButton(id, label)}
              </div>
            })}</div>}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      {checked && <div className="consonant-map-review">
        <p role="status"><strong>{timedOut ? 'Time’s up. ' : ''}Score: {correctCount}/{slots.length} ({Math.round(correctCount / slots.length * 100)}%)</strong></p>
        {!wrong.length ? <p>All matches are correct!</p> : <><h4>Review the correct matches</h4><ul>{wrong.map(({ id, answer, label }) => <li key={id}>{answer} — {label}</li>)}</ul></>}
      </div>}
    </section>
  )
}
