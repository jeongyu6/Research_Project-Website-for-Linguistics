import { qualifiesForNextLevel } from '../levelProgress.js'
import LevelSummary from './LevelSummary.jsx'
import { useEffect, useState } from 'react'
import Level1VowelMapDrop from './level_1/Level1VowelMapDrop.jsx'
import Level2WordVowelMatch from './level_2/Level2WordVowelMatch.jsx'

const resultsKey = 'vowel-map-drop-level-results'

function readResults() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(resultsKey))
    return Object.fromEntries([1, 2].filter((id) => {
      const value = stored?.[id]
      return Number.isInteger(value?.score) && Number.isInteger(value?.total) && value.total > 0 && value.score >= 0 && value.score <= value.total
    }).map((id) => [id, stored[id]]))
  } catch { return {} }
}

function passesLevel1(score, total) {
  return qualifiesForNextLevel(score, total) && score * 10 > total * 7
}


export default function Activity1VowelMapDrop() {
  const [results, setResults] = useState(readResults)
  const [showOverallSummary, setShowOverallSummary] = useState(false)
  const [level, setLevel] = useState(1)
  const [level2Unlocked, setLevel2Unlocked] = useState(false)

  useEffect(() => {
    try { window.localStorage.setItem(resultsKey, JSON.stringify(results)) } catch { /* Results remain available for this visit. */ }
  }, [results])

  function selectLevel(nextLevel) {
    if (nextLevel === 2 && !level2Unlocked) return
    setShowOverallSummary(false)
    setLevel(nextLevel)
  }

  function completeLevel1(score, total, seconds, timedOut) {
    setResults((current) => ({ ...current, 1: { score, total, seconds, timedOut } }))
    if (passesLevel1(score, total)) {
      setLevel2Unlocked(true)
    }
  }

  return (
    <div className="build-sound-levels vowel-map-levels">
      <h3>Activity 1: Vowel Map Drop</h3>
      <div className="practice-level-picker">
        <label htmlFor="vowel-level-select">Vowel Map Drop levels</label>
        <select id="vowel-level-select" value={showOverallSummary ? 'summary' : String(level)}
          aria-describedby={!level2Unlocked ? 'level-two-requirement' : undefined}
          onChange={(event) => event.target.value === 'summary' ? setShowOverallSummary(true) : selectLevel(Number(event.target.value))}>
          <option value="1">Level 1: Vowel Map Drop</option>
          <option value="2" disabled={!level2Unlocked}>Level 2: Match Words to Vowels</option>
          <option value="summary">Overall summary</option>
        </select>
      </div>
      {!level2Unlocked && <p id="level-two-requirement">Score above 70% in Level 1 (at least 10 out of 14) during this visit to unlock Level 2.</p>}
      {showOverallSummary && <LevelSummary results={results} level2Unlocked={level2Unlocked} />}
      <div hidden={showOverallSummary}>
      <div hidden={level !== 1}>
        <Level1VowelMapDrop active={!showOverallSummary && level === 1} onComplete={completeLevel1} level2Unlocked={level2Unlocked} onOpenLevel2={() => selectLevel(2)} />
      </div>
      {level2Unlocked && <div hidden={level !== 2}>
        <Level2WordVowelMatch active={!showOverallSummary && level === 2} onBack={() => selectLevel(1)} onComplete={(score, total, timedOut, seconds) => setResults((current) => ({ ...current, 2: { score, total, timedOut, seconds } }))} onShowSummary={() => setShowOverallSummary(true)} />
      </div>}
      </div>
    </div>
  )
}
