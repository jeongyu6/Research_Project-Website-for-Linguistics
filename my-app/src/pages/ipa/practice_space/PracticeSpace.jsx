import Activity2ConsonantMapDrop from './consonant_map_drop/index.js'
import { useState } from 'react'
import useCompactChoices from './useCompactChoices.js'
import Activity3BuildTheSound from './build_the_sound/index.js'
import Activity4MysterySound from './mystery_sound/index.js'
import Activity1VowelMapDrop from './vowel_map_drop/index.js'
import Activity5VowelDetective from './vowel_detective/index.js'
import FirstConsonantPractice from './first_consonant/index.js'
import LastConsonantPractice from './last_consonant/index.js'
import VowelSoundPractice from './vowel_sound/index.js'

const activities = [
  { name: 'Vowel Map Drop', Component: Activity1VowelMapDrop },
  { name: 'Consonant Map Drop', Component: Activity2ConsonantMapDrop },
  { name: 'Build the Sound', Component: Activity3BuildTheSound },
  { name: 'Odd Sound Out', Component: Activity4MysterySound },
  { name: 'Find the Sound', Component: Activity5VowelDetective },
  { name: 'First Consonant', Component: FirstConsonantPractice },
  { name: 'Last Consonant', Component: LastConsonantPractice },
  { name: 'Vowel Sound', Component: VowelSoundPractice },
]

export default function PracticeSpace() {
  const workspaceRef = useCompactChoices()
  const [activeActivity, setActiveActivity] = useState(0)
  const ActiveActivity = activities[activeActivity].Component

  return (
    <section ref={workspaceRef} className="practice-space-workspace" aria-labelledby="practice-space-heading">
      <div className="practice-navigation">
      <div className="ipa-section-heading">
        <h2 id="practice-space-heading">Practice Space</h2>
        <p>Select an activity to practise identifying and using IPA sounds.</p>
      </div>
      <div className="practice-activity-picker">
        <label htmlFor="practice-activity-select">Choose an activity</label>
        <select id="practice-activity-select" value={activeActivity} onChange={(event) => setActiveActivity(Number(event.target.value))}>
          {activities.map((activity, index) => (
            <option key={activity.name} value={index}>Activity #{index + 1}: {activity.name}</option>
          ))}
        </select>
      </div>
      </div>
      <div className="practice-activity-roomy" role="region" aria-label={`Activity #${activeActivity + 1}: ${activities[activeActivity].name}`}>
        <ActiveActivity />
      </div>
    </section>
  )
}
