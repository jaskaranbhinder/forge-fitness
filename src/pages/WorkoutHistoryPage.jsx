import { ArrowLeft, ArrowRight, CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import WorkoutHistoryCard from '../components/history/WorkoutHistoryCard.jsx'
import { filterWorkoutHistory, readWorkoutHistory } from '../utils/workoutHistory.js'
import '../styles/history.css'

const historyFilters = [
  { id: 'all', label: 'All time' },
  { id: 'this-week', label: 'This week' },
  { id: 'last-week', label: 'Last week' },
  { id: 'this-month', label: 'This month' },
  { id: 'last-month', label: 'Last month' },
]

function WorkoutHistoryPage() {
  const [history] = useState(readWorkoutHistory)
  const [period, setPeriod] = useState('all')
  const [visibleCount, setVisibleCount] = useState(20)
  const filtered = filterWorkoutHistory(history, { period })
  const visible = filtered.slice(0, visibleCount)
  const hasHistory = history.length > 0

  return (
    <div className="history-page">
      <Link className="history-back-link" to="/progress"><ArrowLeft aria-hidden="true" /> Progress</Link>
      <header className="page__header history-page__header">
        <p className="page__eyebrow">TRAINING RECORDS</p>
        <h1>Workout history</h1>
        <p className="page__description">Review your completed training sessions.</p>
      </header>

      {hasHistory ? (
        <>
          <div className="history-toolbar">
            <label className="history-period-select">
              <span>Time period</span>
              <select value={period} onChange={(event) => { setPeriod(event.target.value); setVisibleCount(20) }}>
                {historyFilters.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <p aria-live="polite">{filtered.length} {filtered.length === 1 ? 'workout' : 'workouts'}</p>
          </div>
          {filtered.length ? (
            <>
              <ol className="history-list">
                {visible.map((session) => <WorkoutHistoryCard key={session.id} session={session} />)}
              </ol>
              {visibleCount < filtered.length && (
                <button className="history-load-more" type="button" onClick={() => setVisibleCount((count) => count + 20)}>
                  Load 20 more <ArrowRight aria-hidden="true" />
                </button>
              )}
            </>
          ) : (
            <section className="history-empty history-empty--filtered">
              <CalendarDays aria-hidden="true" />
              <h2>No workouts in this period.</h2>
              <p>Your saved sessions remain in your history.</p>
              <button type="button" onClick={() => setPeriod('all')}>Show all time</button>
            </section>
          )}
        </>
      ) : (
        <section className="history-empty">
          <CalendarDays aria-hidden="true" />
          <p className="page__eyebrow">YOUR TRAINING RECORD</p>
          <h2>No workouts yet.</h2>
          <p>Completed workouts will appear here after you finish a session.</p>
          <div className="history-empty__actions">
            <Link to="/routine">Configure routine</Link>
            <Link to="/">Start training</Link>
          </div>
        </section>
      )}
      {hasHistory && visible.length > 0 && <p className="history-page__updated">Most recent first · Dates shown in your local time.</p>}
    </div>
  )
}

export default WorkoutHistoryPage
