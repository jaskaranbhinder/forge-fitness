import { Award, ArrowRight, Search, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AchievementCard from '../components/records/AchievementCard.jsx'
import PersonalRecordCard from '../components/records/PersonalRecordCard.jsx'
import { getAchievementResults } from '../utils/achievements.js'
import { getPersonalRecordData } from '../utils/personalRecords.js'
import { loadWorkoutHistory } from '../utils/workouts.js'
import '../styles/records.css'

const recordFilters = [
  { id: 'all', label: 'All records' },
  { id: 'recent', label: 'Recently updated' },
  { id: 'load', label: 'Load' },
  { id: 'reps', label: 'Repetitions' },
  { id: 'volume', label: 'Volume' },
]

function RecordsPage() {
  const [history] = useState(loadWorkoutHistory)
  const [view, setView] = useState('records')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const recordData = useMemo(() => getPersonalRecordData(history), [history])
  const achievementData = useMemo(() => getAchievementResults(history, recordData), [history, recordData])
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const records = recordData.records
    .filter((record) => !normalizedQuery || record.exerciseName.toLocaleLowerCase().includes(normalizedQuery))
    .filter((record) => {
      if (filter === 'load') return Boolean(record.heaviestExternalLoad)
      if (filter === 'reps') return Boolean(record.fixedLoadRepsAtHeaviestLoad)
      if (filter === 'volume') return Boolean(record.exerciseSessionVolume)
      return true
    })
    .slice()
    .sort((left, right) => {
      if (filter === 'recent' || filter === 'all') return Date.parse(right.latestEventAt) - Date.parse(left.latestEventAt) || left.exerciseId.localeCompare(right.exerciseId)
      return left.exerciseName.localeCompare(right.exerciseName) || left.exerciseId.localeCompare(right.exerciseId)
    })
  const availableRecordEntries = recordData.records.reduce((total, record) => total
    + Number(Boolean(record.heaviestExternalLoad))
    + Number(Boolean(record.fixedLoadRepsAtHeaviestLoad))
    + Number(Boolean(record.exerciseSessionVolume)), 0)

  return (
    <div className="records-page">
      <header className="page__header records-page__header">
        <p className="page__eyebrow">TRAINING MILESTONES</p>
        <h1>Records &amp; achievements</h1>
        <p className="page__description">Your completed work, recognized.</p>
      </header>

      <section className="records-summary" aria-label="Records summary">
        <div><span>Exercises with records</span><strong>{recordData.records.length}</strong></div>
        <div><span>Available record entries</span><strong>{availableRecordEntries}</strong></div>
        <div><span>Achievements unlocked</span><strong>{achievementData.unlockedCount} / {achievementData.totalCount}</strong></div>
      </section>

      <div className="records-tabs" role="group" aria-label="Records and achievements">
        <button aria-pressed={view === 'records'} onClick={() => setView('records')} type="button">Personal records</button>
        <button aria-pressed={view === 'achievements'} onClick={() => setView('achievements')} type="button">Achievements <span>{achievementData.unlockedCount}/{achievementData.totalCount}</span></button>
      </div>

      {view === 'records' ? (
        <section className="records-section" aria-labelledby="records-section-heading">
          <div className="records-section__heading"><div><p className="page__eyebrow">ALL-TIME BESTS</p><h2 id="records-section-heading">Personal records</h2></div><span>{records.length} {records.length === 1 ? 'exercise' : 'exercises'}</span></div>
          {recordData.records.length > 0 && (
            <div className="records-controls">
              <label className="records-search"><Search aria-hidden="true" /><span className="records-sr-only">Search records by exercise</span><input onChange={(event) => setQuery(event.target.value)} placeholder="Find an exercise" type="search" value={query} /></label>
              <label className="records-filter"><span>Filter records</span><select onChange={(event) => setFilter(event.target.value)} value={filter}>{recordFilters.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
            </div>
          )}

          {records.length ? (
            <div className="personal-record-grid">{records.map((record) => <PersonalRecordCard key={record.exerciseId} record={record} />)}</div>
          ) : recordData.records.length ? (
            <section className="records-empty records-empty--filtered"><h3>No matching records.</h3><p>Try another exercise name or record type.</p><button type="button" onClick={() => { setQuery(''); setFilter('all') }}>Clear filters</button></section>
          ) : (
            <section className="records-empty"><Award aria-hidden="true" /><h3>No personal records yet.</h3><p>Complete workouts and log valid sets to start building records from your actual performance.</p><div><Link to="/workout">Go to Workout</Link><Link to="/routine">Configure a routine</Link></div></section>
          )}
        </section>
      ) : (
        <section className="achievement-section" aria-labelledby="achievement-section-heading">
          <div className="records-section__heading"><div><p className="page__eyebrow">HISTORY-BASED MILESTONES</p><h2 id="achievement-section-heading">Achievements</h2></div><Trophy aria-hidden="true" /></div>
          <p className="achievement-explainer">Achievements are calculated from completed workout history. Deleting qualifying workouts can change their progress or unlock state.</p>
          <div className="achievement-grid">{achievementData.achievements.map((achievement) => <AchievementCard achievement={achievement} key={achievement.id} />)}</div>
          <Link className="records-bottom-link" to="/progress">Training progress <ArrowRight aria-hidden="true" /></Link>
        </section>
      )}
    </div>
  )
}

export default RecordsPage
