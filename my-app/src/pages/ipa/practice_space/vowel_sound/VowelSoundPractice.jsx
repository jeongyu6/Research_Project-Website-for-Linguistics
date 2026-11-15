import ListeningWordPractice from '../ListeningWordPractice.jsx'
import { vowelSoundQuestions } from './questions.js'

export default function VowelSoundPractice() {
  return <ListeningWordPractice questions={vowelSoundQuestions} title="Activity 8: Vowel Sound" sound="vowel sound" id="vowel-sound" />
}
