import { useRef, useState } from 'react'
import QuestionTimer from './QuestionTimer.jsx'
import useAudioPlaying from '../shared/useAudioPlaying.js'

function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
const normalize = (value) => value.trim().normalize('NFC')
  .replaceAll('[', '')
  .replaceAll(']', '')
  .replace(/\s/g, '')
  .replace(/[͜͡]/g, '')

export default function ListeningWordPractice({ questions: source, title, sound, id }) {
  const createSession = () => shuffle(source).map((question) => ({ ...question, choices: shuffle([...new Set(source.map(({ answer }) => answer))]) }))
  const [questions, setQuestions] = useState(createSession)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [checkedAnswers, setCheckedAnswers] = useState({})
  const [timedOut, setTimedOut] = useState(false)
  const [session, setSession] = useState(0)
  const player = useRef(null)
  const { isPlaying, handlersFor, reset: resetPlaying } = useAudioPlaying()
  const question = questions[index]
  const value = answers[question.word] ?? ''
  const finished = timedOut || Object.keys(checkedAnswers).length === questions.length
  const checked = timedOut || Boolean(checkedAnswers[question.word])
  const answeredCount = Object.values(answers).filter((answer) => answer.trim()).length
  const score = source.filter(({ word, answer }) => normalize(answers[word] ?? '') === answer).length
  function stopAudio() {
    if (player.current) { player.current.pause(); player.current.currentTime = 0 }
    resetPlaying()
  }
  function navigate(next) { stopAudio(); setIndex(next) }
  function restart() {
    stopAudio(); setQuestions(createSession()); setIndex(0); setAnswers({}); setCheckedAnswers({}); setTimedOut(false); setSession((current) => current + 1)
  }
  return <section className="sound-activity listening-word-practice" aria-labelledby={`${id}-heading`}>
    <div className="sound-activity-header">
      <h3 id={`${id}-heading`}>{title}</h3>
      <QuestionTimer key={session} questionId={`${id}-session`} duration={360} paused={finished} onExpire={() => { stopAudio(); setTimedOut(true) }} />
    </div>
    <p className="sound-activity-instruction">Listen and select or type the <strong>{sound}</strong> in IPA.</p>
    <div className="sound-activity-actions listening-session-actions">
      <span>Answered {answeredCount} of {questions.length}</span>
      <button type="button" disabled={checked || !normalize(value)} onClick={() => { stopAudio(); setCheckedAnswers((current) => ({ ...current, [question.word]: true })) }}>Check answers</button>
      <button type="button" className="listening-restart" onClick={restart}>Restart practice</button>
    </div>
    <div className="listening-question-body">
    <div key={`${session}-${question.word}`} className={isPlaying ? 'listening-word-prompt listening-word-prompt-playing' : 'listening-word-prompt'}>
      <span className="listening-question-number" aria-live="polite">Question {index + 1} of {questions.length}</span>
      <strong>{question.word}</strong>
      <audio key={`${session}-${question.word}`} ref={player} controls preload="none" src={question.audioSrc} aria-label={isPlaying ? `Playing ${question.word}` : `Listen to ${question.word}`} {...handlersFor(`${session}-${question.word}`)} />
      {isPlaying && <span className="playing-badge playing-badge-on playing-badge-corner"><span className="playing-bars" aria-hidden="true"><i /><i /><i /></span>Playing</span>}
    </div>
    <div className="listening-answer-panel">
    <label className="mobile-choice-picker">Choose a symbol
      <select aria-label={`Symbol choices for ${question.word}`} value={question.choices.includes(normalize(value)) ? normalize(value) : ''} disabled={checked} onChange={(event) => setAnswers((current) => ({ ...current, [question.word]: event.target.value }))}>
        <option value="">Select a symbol…</option>
        {question.choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
      </select>
    </label>
    <label className="listening-word-answer">Your answer
      <input aria-label={`${sound === 'vowel sound' ? 'Vowel sound' : sound[0].toUpperCase() + sound.slice(1).replace(' sound', '')} for ${question.word}`} value={value} disabled={checked} onChange={(event) => setAnswers((current) => ({ ...current, [question.word]: event.target.value }))} autoComplete="off" spellCheck={false} autoCapitalize="none" />
    </label>
    {checked && <p aria-live="polite" className={normalize(value) === question.answer ? 'sound-feedback-correct' : 'sound-feedback-incorrect'}>{normalize(value) === question.answer ? 'Correct' : `Correct answer: [${question.answer}]`}</p>}
    </div>
    </div>
    {finished && <p role="status">{timedOut && 'Time’s up! '}You scored {score} out of {questions.length}. Use Previous and Next to review your answers.</p>}
    <div className="listening-question-footer">
    <div className="question-navigation">
      <button type="button" disabled={index === 0} onClick={() => navigate(index - 1)} aria-label="Previous question">← Previous</button>
      <span>Question {index + 1} of {questions.length}</span>
      <button type="button" disabled={index === questions.length - 1} onClick={() => navigate(index + 1)} aria-label="Next question">Next →</button>
    </div>

    </div>
  </section>
}
