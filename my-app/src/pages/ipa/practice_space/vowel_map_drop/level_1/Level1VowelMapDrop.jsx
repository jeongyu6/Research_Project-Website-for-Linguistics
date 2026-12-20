import useLevelTime from '../../build_the_sound/useLevelTime.js'
import QuestionTimer from '../../QuestionTimer.jsx'
import { useRef, useState } from 'react'
import usePointerDrag from '../../../shared/usePointerDrag.js'
import { mapDropSymbols, vowelChartPositions } from '../../../sound_listening/vowelChartPositions.js'

const dropTargets = vowelChartPositions
  .map((position) => ({ ...position, symbol: position.activitySymbol ?? position.text }))
  .filter((position) => mapDropSymbols.includes(position.symbol))

const vowelLocations = {
  i: 'High + Front', 'ɪ': 'High + Front', 'ʊ': 'High + Back', u: 'High + Back',
  ej: 'Mid + Front', 'ɛ': 'Mid + Front', 'ə': 'Mid + Central', ow: 'Mid-to-high + Back',
  'ʌ': 'Mid + Central', 'ɔj': 'Mid + Back-to-front', 'æ': 'Low + Front',
  aj: 'Low + Central-to-front', aw: 'Low + Central', 'ɑ': 'Low + Back',
}

function shuffleVowels() {
  const symbols = [...mapDropSymbols]
  for (let index = symbols.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[symbols[index], symbols[randomIndex]] = [symbols[randomIndex], symbols[index]]
  }
  return symbols
}

export default function Level1VowelMapDrop({ active = true, onComplete, level2Unlocked, onOpenLevel2 }) {
  const [choiceOrder, setChoiceOrder] = useState(shuffleVowels)
  const [timerSession, setTimerSession] = useState(0)
  const [timedOut, setTimedOut] = useState(false)
  const [placements, setPlacements] = useState({})
  const [placementHistory, setPlacementHistory] = useState([])
  const [selectedSymbol, setSelectedSymbol] = useState('')
  const [selectedTarget, setSelectedTarget] = useState('')
  const [isChecked, setIsChecked] = useState(false)
  const { elapsedSeconds, resetTime } = useLevelTime(active && !isChecked)
  const chartRef = useRef(null)
  // Touch + mouse dragging from the vowel bank onto the chart.
  const { getSourceProps } = usePointerDrag({ onDrop: (symbol, target) => placeSymbol(symbol, target), disabled: timedOut, scopeRef: chartRef })
  const placedSymbols = Object.values(placements)
  const remainingSymbols = choiceOrder.filter((symbol) => !placedSymbols.includes(symbol))
  const incorrectPlacements = Object.entries(placements)
    .filter(([targetSymbol, placedSymbol]) => targetSymbol !== placedSymbol)
    .map(([targetSymbol, placedSymbol]) => ({ targetSymbol, placedSymbol }))

  function placeSymbol(symbol, targetSymbol) {
    if (timedOut) return
    if (!symbol) return
    setPlacements((current) => {
      const next = Object.fromEntries(
        Object.entries(current).filter(([target, placed]) => target !== targetSymbol && placed !== symbol),
      )
      next[targetSymbol] = symbol
      setPlacementHistory((history) => [...history, current])
      return next
    })
    setSelectedSymbol('')
    setSelectedTarget('')
  }

  function undoPlacement() {
    if (timedOut) return
    if (selectedTarget) {
      const symbolToRemove = placements[selectedTarget]
      setPlacements((current) => Object.fromEntries(
        Object.entries(current).filter(([target]) => target !== selectedTarget),
      ))
      setPlacementHistory((history) => history.map((snapshot) => Object.fromEntries(
        Object.entries(snapshot).filter(([, placed]) => placed !== symbolToRemove),
      )))
      setSelectedTarget('')
      return
    }
    if (selectedSymbol) {
      setSelectedSymbol('')
      return
    }
    if (placementHistory.length === 0) return
    const previousPlacements = placementHistory[placementHistory.length - 1]
    setPlacements(previousPlacements)
    setPlacementHistory((history) => history.slice(0, -1))
    setSelectedSymbol('')
    setSelectedTarget('')
  }

  function finishAttempt(expired = false) {
    setTimedOut(expired)
    setIsChecked(true)
    setSelectedSymbol('')
    setSelectedTarget('')
    const score = dropTargets.filter(({ symbol }) => placements[symbol] === symbol).length
    onComplete?.(score, mapDropSymbols.length, elapsedSeconds(), expired)
  }

  function resetChart() {
    setChoiceOrder(shuffleVowels())
    resetTime()
    setTimerSession((session) => session + 1)
    setTimedOut(false)
    setPlacements({})
    setPlacementHistory([])
    setSelectedSymbol('')
    setSelectedTarget('')
    setIsChecked(false)
  }

  return (
    <section className="vowel-map-activity" aria-labelledby="vowel-map-drop-title">
      <div className="vowel-map-controls">
      <div className="sound-activity-header">
        <h4 id="vowel-map-drop-title">Level 1: Place Vowels</h4>
        <div className="sound-activity-meta">
          <QuestionTimer key={timerSession} questionId="chart" duration={180} paused={!active || isChecked} onExpire={() => finishAttempt(true)} />
          <span className="sound-activity-progress">Placed {placedSymbols.length} of {mapDropSymbols.length}</span>
        </div>
      </div>
      {timedOut && <p role="status" className="sound-feedback sound-feedback-incorrect">Time’s up. Review your placements, then try again.</p>}
      <p className="sound-activity-instruction">Choose a vowel from the dropdown, then select its position on the Canadian English vowel chart.</p>

      <label className="mobile-choice-picker">Choose a vowel, then tap a chart target
        <select aria-label="Vowel choices" value={selectedSymbol} disabled={timedOut || remainingSymbols.length === 0} onChange={(event) => { setSelectedSymbol(event.target.value); setSelectedTarget('') }}>
          <option value="">{remainingSymbols.length ? 'Select a vowel…' : 'All vowels placed'}</option>
          {remainingSymbols.map((symbol) => <option key={symbol} value={symbol}>{symbol}</option>)}
        </select>
      </label>
      <p className="drag-bank-hint">Or drag a vowel onto the chart:</p>
      <div className="vowel-map-bank" aria-label="Vowel bank">
        {remainingSymbols.map((symbol) => (
          <button
            type="button"
            {...getSourceProps(symbol)}
            disabled={timedOut}
            className={selectedSymbol === symbol ? 'vowel-bank-symbol vowel-bank-symbol-selected' : 'vowel-bank-symbol'}
            key={symbol}
            aria-pressed={selectedSymbol === symbol}
            onClick={() => setSelectedSymbol(symbol)}
            onDragStart={(event) => event.dataTransfer.setData('text/plain', symbol)}
          >
            {symbol}
          </button>
        ))}
      </div>

      </div>
      <div key={timerSession} className={isChecked ? 'vowel-map-workspace vowel-map-workspace-reviewing' : 'vowel-map-workspace'}>
      <p className="chart-scroll-hint vowel-map-scroll-hint" aria-hidden="true">Swipe sideways to see the whole chart →</p>
      <div className="vowel-map-chart" ref={chartRef} aria-label="Canadian English vowel chart practice area">
        <svg className="vowel-diagram vowel-drop-diagram" viewBox="0 20 980 560" role="group" aria-label="Empty vowel chart">
          <g className="vowel-lines">
            <line x1="120" y1="76" x2="920" y2="76" />
            <line x1="180" y1="210" x2="920" y2="210" />
            <line x1="260" y1="420" x2="920" y2="420" />
            <line x1="320" y1="560" x2="920" y2="560" />
            <line x1="920" y1="76" x2="920" y2="560" />
            <line x1="120" y1="76" x2="320" y2="560" />
            <line x1="320" y1="76" x2="520" y2="560" />
            <line x1="720" y1="76" x2="720" y2="560" />
          </g>
          <g className="vowel-row-labels">
            <text x="74" y="146">High</text><text x="74" y="318">Mid</text><text x="74" y="492">Low</text>
          </g>
          <g className="vowel-column-labels">
            <text x="220" y="50">Front</text><text x="520" y="50">Central</text><text x="820" y="50">Back</text>
          </g>
          {dropTargets.map(({ symbol, x, y }, index) => {
            const placedSymbol = placements[symbol]
            const checkedClass = isChecked
              ? placedSymbol === symbol ? ' vowel-drop-target-correct' : ' vowel-drop-target-incorrect'
              : ''
            const selectedClass = selectedTarget === symbol ? ' vowel-drop-target-selected' : ''
            return (
            <g
              className={`vowel-drop-target${placedSymbol ? ' vowel-drop-target-filled' : ''}${checkedClass}${selectedClass}`}
              key={symbol}
              transform={`translate(${x} ${y})`}
              role="button"
              tabIndex="0"
              data-drop-target={symbol}
              aria-label={`Vowel chart target ${index + 1}`}
              aria-pressed={selectedTarget === symbol}
              onClick={() => {
                if (selectedSymbol) placeSymbol(selectedSymbol, symbol)
                else if (placedSymbol) setSelectedTarget((current) => current === symbol ? '' : symbol)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  if (selectedSymbol) placeSymbol(selectedSymbol, symbol)
                  else if (placedSymbol) setSelectedTarget((current) => current === symbol ? '' : symbol)
                }
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                placeSymbol(event.dataTransfer.getData('text/plain'), symbol)
              }}
            >
              <circle r="31" />
              {placedSymbol && <text key={`symbol-${placedSymbol}`} className="drop-snap-symbol" textAnchor="middle" dominantBaseline="central">{placedSymbol}</text>}
              {placedSymbol && <circle key={`ring-${placedSymbol}`} className="drop-snap-ring" r="31" aria-hidden="true" />}
              {isChecked && <text className="drop-mark" x="30" y="-24" textAnchor="middle" dominantBaseline="central" aria-hidden="true">{placedSymbol === symbol ? '✓' : '✗'}</text>}
            </g>
          )})}
        </svg>
      </div>

      {isChecked && (
        <section className="vowel-map-review" aria-labelledby="vowel-map-review-heading">
          <h4 id="vowel-map-review-heading">Answer Summary</h4>
          {level2Unlocked && <button type="button" className="activity-restart-button" onClick={onOpenLevel2}>Continue to Level 2</button>}
          {incorrectPlacements.length === 0 && remainingSymbols.length === 0 ? (
            <p>Excellent! All {mapDropSymbols.length} vowels are in the correct positions.</p>
          ) : (
            <>
              {incorrectPlacements.length > 0 && <p>{incorrectPlacements.length} {incorrectPlacements.length === 1 ? 'vowel was' : 'vowels were'} placed incorrectly. Review the correct locations:</p>}
              {incorrectPlacements.length > 0 && (
                <ul>
                  {incorrectPlacements.map(({ placedSymbol }) => <li key={placedSymbol}><strong>{placedSymbol}</strong> → {vowelLocations[placedSymbol]}</li>)}
                </ul>
              )}
              {remainingSymbols.length > 0 && <p className="vowel-map-review-missing">{remainingSymbols.length} {remainingSymbols.length === 1 ? 'vowel still needs' : 'vowels still need'} to be placed.</p>}
              <p className="vowel-map-review-help">Select a vowel on the chart and choose Undo, then place it in the correct location.</p>
            </>
          )}
        </section>
      )}
      </div>
      <div className="vowel-map-actions">
        <button type="button" className="vowel-map-undo-button" disabled={timedOut || (!selectedTarget && !selectedSymbol && placementHistory.length === 0)} onClick={undoPlacement}>Undo</button>
        {!isChecked && <button type="button" className="vowel-map-check-button" disabled={placedSymbols.length !== mapDropSymbols.length} onClick={() => finishAttempt()}>Check My Answer</button>}
        <button type="button" className="activity-restart-button" onClick={resetChart}>{isChecked ? 'Try again' : 'Reset chart'}</button>
      </div>
    </section>
  )
}
